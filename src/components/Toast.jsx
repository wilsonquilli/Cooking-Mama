import { dismissToast, useToast } from '../lib/toast.js';

function Toast() {
  const toast = useToast();

  return (
    <div className="toast-area" role="status">
      {toast && (
        <div className="toast">
          <span>{toast.message}</span>
          {toast.undo && (
            <button type="button" onClick={() => { toast.undo(); dismissToast(); }}>Undo</button>
          )}
        </div>
      )}
    </div>
  );
}

export default Toast;
