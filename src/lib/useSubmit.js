import { useState } from 'react';

// Runs a form's request once at a time and keeps its error message for the form to show.
export function useSubmit(action) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event?.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  return { submit, busy, error };
}
