import { act, fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { AuthForm } from '@/features/auth/components/AuthForm';
import { useSession } from '@/features/auth/store';
import { Contents } from '@/features/builder/components/Contents';
import { Finish } from '@/features/builder/components/Finish';
import { toStemMap } from '@/features/builder/catalog';
import { emptyDesign } from '@/features/builder/design';
import { useBuilder } from '@/features/builder/store';
import { seedStems } from '@/features/catalog/repository';
import { Stepper } from '../Stepper';

const stems = toStemMap(seedStems);

describe('Stepper', () => {
  it('counts within its limits and names its buttons', async () => {
    const onChange = jest.fn();
    await render(<Stepper label="Red rose" value={1} min={0} max={2} onChange={onChange} />);
    await fireEvent.press(screen.getByLabelText('One more Red rose'));
    await fireEvent.press(screen.getByLabelText('Remove Red rose'));
    expect(onChange.mock.calls).toEqual([[2], [0]]);
  });
});

describe('AuthForm', () => {
  it('explains what is missing instead of sending an empty form', async () => {
    const user = userEvent.setup();
    await render(<AuthForm />);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter an email like name@example.com')).toBeTruthy();
    expect(screen.getByText('Use at least 8 characters')).toBeTruthy();
  });

  it('sends what was typed when the go key comes before the next render', async () => {
    const signIn = jest.fn().mockResolvedValue(undefined);
    const original = useSession.getState().signIn;
    useSession.setState({ signIn });
    await render(<AuthForm />);
    await fireEvent.changeText(screen.getByLabelText('Email'), 'ada@example.com');
    const { onChangeText, onSubmitEditing } = screen.getByLabelText('Password').props;
    await act(async () => {
      onChangeText('sweet-peas');
      onSubmitEditing();
    });
    useSession.setState({ signIn: original });
    expect(signIn).toHaveBeenCalledWith('ada@example.com', 'sweet-peas');
  });
});

describe('bouquet panels', () => {
  beforeEach(() => useBuilder.getState().load(emptyDesign()));

  it('changes how many of a stem are in the bouquet', async () => {
    useBuilder.getState().addStem('red-rose', stems);
    const user = userEvent.setup();
    await render(<Contents stems={stems} />);
    await user.press(screen.getByLabelText('One more Red rose'));
    expect(useBuilder.getState().history.present.items).toHaveLength(2);
    expect(screen.getByText('2 stems')).toBeTruthy();
  });

  it('switches paper and ribbon', async () => {
    const user = userEvent.setup();
    await render(<Finish />);
    await user.press(screen.getByLabelText('Kraft, $4.00'));
    await user.press(screen.getByLabelText('Lilac, $3.00'));
    expect(useBuilder.getState().history.present).toMatchObject({ wrap: 'kraft', ribbon: 'lilac' });
  });
});
