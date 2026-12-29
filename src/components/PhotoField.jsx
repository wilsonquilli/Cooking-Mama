import { useState } from 'react';
import { Camera } from 'lucide-react';
import { savePhoto, usePhoto } from '../lib/images.js';

function PhotoField({ photo, onChange }) {
  const url = usePhoto(photo);
  const [error, setError] = useState('');

  const handleFile = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      onChange(await savePhoto(file));
      setError('');
    } catch {
      setError("That photo couldn't be opened. Try a JPG or PNG.");
    }
  };

  return (
    <div className="photo-field">
      <label className="photo-pick">
        {url ? <img src={url} alt="Chosen photo" /> : <Camera aria-hidden="true" />}
        <span>{photo ? 'Change photo' : 'Add a photo'}</span>
        <input type="file" accept="image/*" className="sr-only" onChange={handleFile} />
      </label>
      {photo && <button type="button" className="text-button" onClick={() => onChange(null)}>Remove photo</button>}
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  );
}

export default PhotoField;
