
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

const CATEGORIES = [
  'Plant Care',
  'Gardening Tips',
  'Pests & Diseases',
  'Harvesting'
];

const AVAILABLE_TAGS = [
  'Watering',
  'Soil',
  'Sunlight',
  'Fertilising',
  'Pruning',
  'Indoor Plants',
  'Outdoor Plants',
  'Vegetables',
  'Herbs',
  'Pest Control'
];

function CreatePost() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState([]);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function handleTagChange(tag) {
    setTags((previousTags) =>
      previousTags.includes(tag)
        ? previousTags.filter((item) => item !== tag)
        : [...previousTags, tag]
    );
  }

  function handleImageChange(event) {
    const selectedImage = event.target.files[0];

    if (!selectedImage) return;

    if (!selectedImage.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }

    if (selectedImage.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5 MB.');
      return;
    }

    setError('');
    setImage(selectedImage);
    setPreview(URL.createObjectURL(selectedImage));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!content.trim()) {
      setError('Please write something before sharing.');
      return;
    }

    if (!category) {
      setError('Please select a category.');
      return;
    }

    setLoading(true);

    let uploadedImagePath = null;

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;

      if (!user) {
        throw new Error('Please log in before creating a post.');
      }

      let imageUrl = null;

      if (image) {
        const filePath =
          `${user.id}/${crypto.randomUUID()}-${image.name}`;

        const { data: uploadData, error: uploadError } =
          await supabase.storage
            .from('community-images')
            .upload(filePath, image);

        if (uploadError) throw uploadError;

        uploadedImagePath = uploadData.path;

        const { data: publicUrlData } = supabase.storage
          .from('community-images')
          .getPublicUrl(uploadedImagePath);

        imageUrl = publicUrlData.publicUrl;
      }

      const { error: insertError } = await supabase
        .from('community_posts')
        .insert({
          user_id: user.id,
          content: content.trim(),
          image_url: imageUrl,
          category: category,
          tags: tags
        });

      if (insertError) throw insertError;

      navigate('/community');

    } catch (error) {
      console.error('Error creating post:', error);

      if (uploadedImagePath) {
        await supabase.storage
          .from('community-images')
          .remove([uploadedImagePath]);
      }

      setError(error.message || 'Unable to create post.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-green-50 p-6">
      <div className="mx-auto max-w-2xl">

        <button
          type="button"
          onClick={() => navigate('/community')}
          className="mb-5 text-green-700 hover:underline"
        >
          ← Back to Community
        </button>

        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h1 className="mb-2 text-3xl font-bold text-green-800">
            Create a Post 🌱
          </h1>

          <p className="mb-6 text-gray-600">
            Share your gardening journey with the community!
          </p>

          <form onSubmit={handleSubmit}>

            <label className="mb-2 block font-medium text-gray-700">
              What's growing in your garden?
            </label>

            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Share your gardening experience..."
              rows="5"
              maxLength="1000"
              className="w-full rounded-lg border border-green-200 p-3 outline-none focus:border-green-500"
            />

            <p className="mt-1 text-right text-sm text-gray-400">
              {content.length}/1000
            </p>

            {/* Category selection */}
            <label className="mb-2 mt-5 block font-medium text-gray-700">
              Post Category
            </label>

            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="w-full rounded-lg border border-green-200 bg-white p-3 outline-none focus:border-green-500"
            >
              <option value="">Select a category</option>

              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            {/* Topic tags selection */}
            <label className="mb-3 mt-5 block font-medium text-gray-700">
              Topic Tags (select multiple)
            </label>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {AVAILABLE_TAGS.map((tag) => (
                <label
                  key={tag}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-green-200 p-3 text-sm text-gray-700 hover:bg-green-50"
                >
                  <input
                    type="checkbox"
                    checked={tags.includes(tag)}
                    onChange={() => handleTagChange(tag)}
                    className="accent-green-700"
                  />

                  {tag}
                </label>
              ))}
            </div>

            <label className="mb-2 mt-5 block font-medium text-gray-700">
              Add a photo (optional)
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="block w-full text-sm text-gray-600"
            />

            {preview && (
              <div className="mt-4">
                <img
                  src={preview}
                  alt="Selected image preview"
                  className="max-h-72 w-full rounded-lg object-cover"
                />

                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(preview);
                    setImage(null);
                    setPreview('');

                    if (fileInputRef.current) {
                      fileInputRef.current.value = '';
                    }
                  }}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100 hover:border-red-300"
                >
                  <span>🗑️</span>
                  Remove image
                </button>
              </div>
            )}

            {error && (
              <p className="mt-4 text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-6 w-full rounded-lg bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Sharing...' : 'Share Post'}
            </button>

          </form>
        </div>
      </div>
    </div>
  );
}

export default CreatePost;
