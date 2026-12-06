
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

function CommunityFeed() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchPosts() {
      setLoading(true);
      setError('');

      try {
        const { data, error } = await supabase
          .from('community_posts')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          throw error;
        }

        setPosts(data || []);
      } catch (error) {
        console.error('Error fetching posts:', error);
        setError('Unable to load community posts.');
      } finally {
        setLoading(false);
      }
    }

    fetchPosts();
  }, []);

  return (
    <div className="min-h-screen bg-green-50 p-6">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-2 text-3xl font-bold text-green-800">
          Community Forum 🌱
        </h1>

        <p className="mb-6 text-gray-600">
          Share your gardening journey with the community!
        </p>

        {loading && <p>Loading posts...</p>}

        {error && <p className="text-red-600">{error}</p>}

        {!loading && !error && posts.length === 0 && (
          <p className="rounded-lg bg-white p-6 text-gray-600">
            No posts yet. Be the first to share something!
          </p>
        )}

        <div className="space-y-4">
          {posts.map((post) => (
            <article
              key={post.id}
              className="rounded-xl bg-white p-5 shadow-sm"
            >
              <p className="mb-3 whitespace-pre-wrap text-gray-800">
                {post.content}
              </p>

              {post.image_url && (
                <img
                  src={post.image_url}
                  alt="Community post"
                  className="mb-3 max-h-96 w-full rounded-lg object-cover"
                />
              )}

              <p className="text-sm text-gray-400">
                {new Date(post.created_at).toLocaleString()}
              </p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CommunityFeed;
