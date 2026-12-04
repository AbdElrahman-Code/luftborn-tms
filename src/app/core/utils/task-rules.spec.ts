describe('isOverdue', () => {
  // TODO(user): turn these into real tests once the rule is implemented. They are todos on
  // purpose: the function is a stub, so nothing here may assume how it behaves yet.
  it.todo('is true when the due date is before today and the task is not done');
  it.todo('is false when the due date is today');
  it.todo('is false when the due date is in the future');
  it.todo('is false for a done task even when its due date has passed');
  it.todo('compares calendar days in local time rather than UTC instants');
  it.todo('uses the injected `today` instead of the real clock');
});
