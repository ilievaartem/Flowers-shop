import { Image } from 'expo-image';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { stemImage } from '@/features/catalog/images';
import { colors } from '@/theme/tokens';
import type { StemMap } from '../catalog';
import { CANVAS, LIMITS, clamp, hitTest, normaliseAngle, toWorld } from '../geometry';
import type { BouquetDesign, Placement, Stem } from '../types';
import { createNode, moveNode, type NodeMap, type NodeValues } from './nodes';
import { Ribbon, WrapBack, WrapFront } from './Paper';
import { STEM_LENGTH, STEM_WIDTH, lowerStem, seedOf, upperStem, type Segment } from './stemLine';
import { StemBar } from './StemBar';
import { useCanvasWheel } from './useCanvasWheel';

type Props = {
  design: BouquetDesign;
  stems: StemMap;
  width: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onPlace: (id: string, next: Placement) => void;
};

/** Distance in screen pixels between a selected flower and its handles. */
const HANDLE_GAP = 16;
const HANDLE_REACH = 26;

type Drawn = { id: string; stem: Stem; width: number; height: number };
type Mode = 'none' | 'move' | 'rotate' | 'resize';

export function EditorCanvas({ design, stems, width, selectedId, onSelect, onPlace }: Props) {
  const still = useReducedMotion();
  const k = width / CANVAS.width;
  const { items } = design;

  const drawn = useMemo<Drawn[]>(
    () =>
      items.flatMap((item) => {
        const stem = stems.get(item.stemId);
        if (!stem) return [];
        return [
          { id: item.id, stem, width: stem.width, height: stem.width / stemImage(stem.id).aspect },
        ];
      }),
    [items, stems],
  );

  // One set of shared values per stem, kept for as long as the stem is in the bouquet.
  const [registry] = useState(() => new Map<string, NodeValues>());
  const nodes = useMemo<NodeMap>(() => {
    const map: NodeMap = {};
    for (const item of items) {
      let node = registry.get(item.id);
      if (!node) {
        node = createNode(item, still);
        registry.set(item.id, node);
      }
      map[item.id] = node;
    }
    return map;
  }, [items, registry, still]);

  const gust = useSharedValue(0);
  const known = useRef(new Set<string>());
  useEffect(() => {
    let arrivals = 0;
    for (const item of items) {
      const isNew = !known.current.has(item.id);
      moveNode(nodes[item.id]!, item, isNew ? arrivals++ * 45 : 0, still);
    }
    known.current = new Set(items.map((i) => i.id));
    for (const id of registry.keys()) if (!known.current.has(id)) registry.delete(id);
    if (arrivals > 0 && !still) {
      gust.set(
        withSequence(
          withTiming(1, { duration: 180 }),
          withSpring(0, { damping: 5, stiffness: 60, mass: 0.8 }),
        ),
      );
    }
  }, [items, nodes, registry, gust, still]);

  const mode = useSharedValue<Mode>('none');
  const grabbed = useSharedValue<string | null>(null);
  const running = useSharedValue(0);
  const touched = useSharedValue(false);
  const start = useSharedValue({ x: 0, y: 0, rotation: 0, scale: 1, angle: 0, reach: 1 });

  const commit = useCallback(
    (id: string, x: number, y: number, rotation: number, scale: number) =>
      onPlace(id, { x, y, rotation, scale }),
    [onPlace],
  );

  const gesture = useMemo(() => {
    const read = (id: string): Placement => {
      'worklet';
      const n = nodes[id]!;
      return { x: n.x.value, y: n.y.value, rotation: n.rotation.value, scale: n.scale.value };
    };
    const begin = () => {
      'worklet';
      running.set(running.value + 1);
      touched.set(true);
    };
    const finish = () => {
      'worklet';
      running.set(running.value - 1);
      const id = grabbed.value;
      if (running.value > 0 || id === null || !nodes[id] || !touched.value) return;
      touched.set(false);
      const p = read(id);
      scheduleOnRN(commit, id, p.x, p.y, p.rotation, p.scale);
    };

    const pan = Gesture.Pan()
      .minDistance(3)
      .onBegin((e) => {
        const px = e.x / k;
        const py = e.y / k;
        const current = drawn.find((d) => d.id === selectedId);
        if (current) {
          const p = read(current.id);
          const gap = HANDLE_GAP / k / p.scale;
          const near = (dx: number, dy: number) => {
            const at = toWorld(p, dx, dy);
            return Math.hypot(at.x - px, at.y - py) < HANDLE_REACH / k;
          };
          const hold = (next: Mode) => {
            mode.set(next);
            grabbed.set(current.id);
            start.set({
              ...p,
              angle: Math.atan2(py - p.y, px - p.x),
              reach: Math.max(1, Math.hypot(px - p.x, py - p.y)),
            });
          };
          if (near(0, -current.height / 2 - gap * 1.6)) return hold('rotate');
          if (near(current.width / 2 + gap / 2, current.height / 2 + gap / 2))
            return hold('resize');
        }
        const list = drawn.map((d) => ({
          ...read(d.id),
          id: d.id,
          width: d.width,
          height: d.height,
        }));
        // A selected flower keeps hold of touches that land on it, even under other petals.
        const own =
          selectedId === null
            ? null
            : hitTest(
                list.filter((n) => n.id === selectedId),
                px,
                py,
              );
        const hit = own ?? hitTest(list, px, py);
        grabbed.set(hit?.id ?? null);
        mode.set(hit ? 'move' : 'none');
        if (hit) {
          start.set({
            x: hit.x,
            y: hit.y,
            rotation: hit.rotation,
            scale: hit.scale,
            angle: 0,
            reach: 1,
          });
        }
        if ((hit?.id ?? null) !== selectedId) scheduleOnRN(onSelect, hit?.id ?? null);
      })
      .onStart(begin)
      .onUpdate((e) => {
        const id = grabbed.value;
        const node = id === null ? undefined : nodes[id];
        if (!node) return;
        const s = start.value;
        if (mode.value === 'move') {
          node.x.set(clamp(s.x + e.translationX / k, LIMITS.minX, LIMITS.maxX));
          node.y.set(clamp(s.y + e.translationY / k, LIMITS.minY, LIMITS.maxY));
          return;
        }
        const dx = e.x / k - s.x;
        const dy = e.y / k - s.y;
        if (mode.value === 'rotate') {
          const turned = s.rotation + ((Math.atan2(dy, dx) - s.angle) * 180) / Math.PI;
          node.rotation.set(normaliseAngle(turned));
        } else if (mode.value === 'resize') {
          const next = (s.scale * Math.hypot(dx, dy)) / s.reach;
          node.scale.set(clamp(next, LIMITS.minScale, LIMITS.maxScale));
        }
      })
      .onEnd(finish);

    const pinch = Gesture.Pinch()
      .onStart(begin)
      .onUpdate((e) => {
        const node = grabbed.value === null ? undefined : nodes[grabbed.value];
        if (node) {
          node.scale.set(clamp(start.value.scale * e.scale, LIMITS.minScale, LIMITS.maxScale));
        }
      })
      .onEnd(finish);

    const rotate = Gesture.Rotation()
      .onStart(begin)
      .onUpdate((e) => {
        const node = grabbed.value === null ? undefined : nodes[grabbed.value];
        if (node) {
          node.rotation.set(normaliseAngle(start.value.rotation + (e.rotation * 180) / Math.PI));
        }
      })
      .onEnd(finish);

    return Gesture.Simultaneous(pan, pinch, rotate);
  }, [nodes, drawn, k, selectedId, commit, onSelect, grabbed, mode, running, start, touched]);

  const wheelRef = useCanvasWheel(selectedId ? nodes[selectedId] : undefined, (p) => {
    if (selectedId) onPlace(selectedId, p);
  });

  const selected = drawn.find((d) => d.id === selectedId);
  const height = width * (CANVAS.height / CANVAS.width);

  return (
    <GestureDetector gesture={gesture} touchAction="none" userSelect="none">
      <View
        ref={wheelRef}
        collapsable={false}
        testID="bouquet-canvas"
        role="img"
        aria-label={`Bouquet with ${drawn.length} stems`}
        style={[styles.canvas, { width, height }]}
      >
        <View style={styles.paper}>
          <WrapBack wrap={design.wrap} width={width} />
        </View>
        {drawn.map((d) => (
          <Stalk key={d.id} drawn={d} node={nodes[d.id]!} k={k} />
        ))}
        {drawn.map((d) => (
          <Flower key={d.id} drawn={d} node={nodes[d.id]!} k={k} gust={gust} />
        ))}
        <View style={styles.paper}>
          <WrapFront wrap={design.wrap} width={width} />
        </View>
        {drawn.length > 0 ? (
          <View style={styles.paper}>
            <Ribbon ribbon={design.ribbon} width={width} />
          </View>
        ) : null}
        {selected ? <Selection drawn={selected} node={nodes[selected.id]!} k={k} /> : null}
      </View>
    </GestureDetector>
  );
}

type PartProps = { drawn: Drawn; node: NodeValues; k: number };

function segmentStyle(s: Segment, k: number) {
  'worklet';
  return {
    transform: [
      { translateX: (s.cx - STEM_WIDTH / 2) * k },
      { translateY: (s.cy - STEM_LENGTH / 2) * k },
      { rotate: `${s.angle}rad` },
      { scaleY: s.stretch },
    ],
  };
}

const Stalk = memo(function Stalk({ drawn, node, k }: PartProps) {
  const { stem, width, height, id } = drawn;
  const dx = (stem.attach.x - 0.5) * width;
  const dy = (stem.attach.y - 0.5) * height;
  const seed = useMemo(() => seedOf(id), [id]);
  const upper = useAnimatedStyle(() =>
    segmentStyle(
      upperStem(
        {
          x: node.x.value,
          y: node.y.value,
          rotation: node.rotation.value,
          scale: node.scale.value,
        },
        dx,
        dy,
      ),
      k,
    ),
  );
  const lower = useAnimatedStyle(() => segmentStyle(lowerStem(node.x.value, seed), k));
  const size = { width: STEM_WIDTH * k, height: STEM_LENGTH * k };
  return (
    <>
      <Animated.View style={[styles.part, size, upper]}>
        <StemBar color={stem.stemColor} />
      </Animated.View>
      <Animated.View style={[styles.part, size, lower]}>
        <StemBar color={stem.stemColor} />
      </Animated.View>
    </>
  );
});

const Flower = memo(function Flower({
  drawn,
  node,
  k,
  gust,
}: PartProps & { gust: SharedValue<number> }) {
  const { stem, width, height, id } = drawn;
  const sway = useMemo(() => (seedOf(id) - 0.5) * 11, [id]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: (node.x.value - width / 2) * k },
      { translateY: (node.y.value - height / 2) * k },
      { rotate: `${node.rotation.value + gust.value * sway}deg` },
      { scale: node.scale.value },
    ],
  }));
  return (
    <Animated.View
      testID={`flower-${stem.id}`}
      style={[styles.part, { width: width * k, height: height * k }, style]}
    >
      <Image source={stemImage(stem.id).source} alt="" contentFit="contain" style={styles.fill} />
    </Animated.View>
  );
});

function Selection({ drawn, node, k }: PartProps) {
  const { width, height } = drawn;
  const box = useAnimatedStyle(() => {
    const w = width * node.scale.value * k + HANDLE_GAP;
    const h = height * node.scale.value * k + HANDLE_GAP;
    return {
      width: w,
      height: h,
      transform: [
        { translateX: node.x.value * k - w / 2 },
        { translateY: node.y.value * k - h / 2 },
        { rotate: `${node.rotation.value}deg` },
      ],
    };
  });
  return (
    <Animated.View style={[styles.part, styles.selection, box]} testID="selection">
      <View style={styles.rotateLine} />
      <View style={[styles.handle, styles.rotateHandle]} testID="rotate-handle" />
      <View style={[styles.handle, styles.resizeHandle]} testID="resize-handle" />
    </Animated.View>
  );
}

const HANDLE = 18;
const styles = StyleSheet.create({
  canvas: { cursor: 'pointer' },
  paper: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' },
  part: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' },
  fill: { width: '100%', height: '100%' },
  selection: { borderWidth: 1.5, borderColor: colors.sweetpeaDeep, borderRadius: 8 },
  handle: {
    position: 'absolute',
    width: HANDLE,
    height: HANDLE,
    borderRadius: HANDLE / 2,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.sweetpeaDeep,
  },
  rotateLine: {
    position: 'absolute',
    top: -HANDLE_GAP,
    left: '50%',
    width: 1.5,
    height: HANDLE_GAP,
    backgroundColor: colors.sweetpeaDeep,
  },
  rotateHandle: { top: -HANDLE_GAP - HANDLE / 2, left: '50%', marginLeft: -HANDLE / 2 },
  resizeHandle: { right: -HANDLE / 2, bottom: -HANDLE / 2, borderRadius: 4 },
});
