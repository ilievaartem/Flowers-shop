/** An error whose message is written for customers and safe to show. */
export class UserError extends Error {
  override name = 'UserError';
}

export function messageOf(error: unknown): string {
  if (error instanceof UserError) return error.message;
  return 'Something went wrong on our side. Please try again.';
}
