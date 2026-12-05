import { useId, useState } from 'react';
import { Button } from '../Layout/Button';

const styles = [
  { value: 'lorelei', label: 'Lorelei' },
  { value: 'pixel-art', label: 'Pixel Art' },
  { value: 'identicon', label: 'Identicon' },
  { value: 'bottts', label: 'Robot' },
  { value: 'avataaars', label: 'Portrait' },
  { value: 'thumbs', label: 'Thumbs' },
  { value: 'initials', label: 'Initials' }
];

function avatarUrl(style, seed) {
  return `https://api.dicebear.com/8.x/${style}/svg?seed=${encodeURIComponent(seed.trim() || 'anonymous')}`;
}

async function preparePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a JPG, PNG, or WebP photo.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Choose a photo under 10 MB.');
  }

  const image = await createImageBitmap(file).catch(() => {
    throw new Error('This photo could not be opened. Try a different file.');
  });

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const cropSize = Math.min(image.width, image.height);
    const context = canvas.getContext('2d');
    context.fillStyle = '#001B3D';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(
      image, (image.width - cropSize) / 2, (image.height - cropSize) / 2,
      cropSize, cropSize, 0, 0, canvas.width, canvas.height
    );

    const preferred = canvas.toDataURL('image/jpeg', 0.8);
    const photo = preferred.length > 55_000 ? canvas.toDataURL('image/jpeg', 0.6) : preferred;
    if (photo.length > 55_000) throw new Error('This photo is too detailed to save. Try a smaller image.');
    return photo;
  } finally {
    image.close();
  }
}

export default function AvatarSelector({ user, onSave, onCancel }) {
  const formId = useId();
  const [style, setStyle] = useState('');
  const [seed, setSeed] = useState(user?.username || '');
  const [preview, setPreview] = useState(() => user?.avatar || avatarUrl(styles[0].value, user?.username || ''));
  const [error, setError] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [processing, setProcessing] = useState(false);

  const showPreview = (source) => {
    setPreview(source);
    setPreviewFailed(false);
    setError('');
  };

  const changeStyle = (event) => {
    const nextStyle = event.target.value;
    setStyle(nextStyle);
    if (nextStyle) showPreview(avatarUrl(nextStyle, seed));
  };

  const changeSeed = (value) => {
    setSeed(value);
    if (style) showPreview(avatarUrl(style, value));
  };

  const handlePhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setProcessing(true);
    setError('');
    try {
      showPreview(await preparePhoto(file));
    } catch (failure) {
      setError(failure.message || 'Could not open that photo.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-5">
      <h3 className="text-xl font-semibold text-white text-center">Choose a Profile Photo</h3>

      <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-yellow-400/40 bg-white/10">
        {previewFailed ? (
          <span className="text-xs text-gray-300">No preview</span>
        ) : (
          <img
            src={preview}
            alt="Profile photo preview"
            className="h-full w-full object-cover"
            onError={() => setPreviewFailed(true)}
          />
        )}
      </div>

      <div>
        <label htmlFor={formId + '-photo'} className="block text-sm font-medium text-gray-300">Upload a photo</label>
        <input
          id={formId + '-photo'}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={processing}
          onChange={handlePhoto}
          className="mt-1 block w-full text-sm text-gray-300 file:mr-3 file:rounded file:border-0 file:bg-yellow-400 file:px-3 file:py-2 file:font-semibold file:text-black"
        />
        <p className="mt-1 text-xs text-gray-400">JPG, PNG, or WebP up to 10 MB. Your photo appears on the leaderboard.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={formId + '-style'} className="block text-sm font-medium text-gray-300">Avatar style</label>
          <select
            id={formId + '-style'}
            value={style}
            disabled={processing}
            onChange={changeStyle}
            className="mt-1 w-full rounded border border-white/20 bg-gray-800 p-2 text-white"
          >
            <option value="">Choose a style</option>
            {styles.map(option => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={formId + '-seed'} className="block text-sm font-medium text-gray-300">Avatar variation</label>
          <input
            id={formId + '-seed'}
            value={seed}
            maxLength={60}
            disabled={processing || !style}
            onChange={(event) => changeSeed(event.target.value)}
            className="mt-1 w-full rounded border border-white/20 bg-gray-800 p-2 text-white"
          />
        </div>
      </div>

      {(error || previewFailed) && (
        <p role="alert" className="text-sm text-red-300">{error || 'This avatar could not load. Try a different style or upload a photo.'}</p>
      )}

      <div className="flex justify-end gap-3">
        <Button type="button" variant="ghost" onClick={onCancel}>Back</Button>
        <Button
          type="button"
          variant="primary"
          onClick={() => onSave({ avatar: preview })}
          disabled={processing || previewFailed}
        >
          {processing ? 'Preparing photo…' : 'Use This Photo'}
        </Button>
      </div>
    </div>
  );
}
