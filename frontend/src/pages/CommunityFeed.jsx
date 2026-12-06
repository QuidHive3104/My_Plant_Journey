
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

function CommunityFeed() {
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commentErrors, setCommentErrors] = useState({});
  const [submittingPostId, setSubmittingPostId] = useState(null);

  useEffect(() => {
    async function fetchPostsAndComments() {
      setLoading(true);
      setError('');

      try {
        const { data: postData, error: postError } = await supabase
          .from('community_posts')
          .select('*')
          .order('created_at', { ascending: false });

        if (postError) throw postError;

        setPosts(postData || []);

        const { data: commentData, error: commentError } = await supabase
          .from('comments')
          .select('*')
          .order('created_at', { ascending: true });

        if (commentError) throw commentError;

        const groupedComments = {};

        (commentData || []).forEach((comment) => {
          if (!groupedComments[comment.post_id]) {
            groupedComments[comment.post_id] = [];
          }

          groupedComments[comment.post_id].push(comment);
        });

        setComments(groupedComments);
      } catch (error) {
        console.error('Error fetching community data:', error);
        setError('Unable to load community posts or comments.');
      } finally {
        setLoading(false);
      }
    }

    fetchPostsAndComments();
  }, []);

  async function handleAddComment(postId) {
    const content = (commentInputs[postId] || '').trim();

    if (!content) {
      setCommentErrors((previous) => ({
        ...previous,
        [postId]: 'Please write a comment before submitting.'
      }));
      return;
    }

    setSubmittingPostId(postId);

    setCommentErrors((previous) => ({
      ...previous,
      [postId]: ''
    }));

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Please log in to comment.');

      const { data, error } = await supabase
        .from('comments')
        .insert({
          post_id: postId,
          user_id: user.id,
          content: content
        })
        .select()
        .single();

      if (error) throw error;

      setComments((previous) => ({
        ...previous,
        [postId]: [...(previous[postId] || []), data]
      }));

      setCommentInputs((previous) => ({
        ...previous,
        [postId]: ''
      }));
    } catch (error) {
      console.error('Error adding comment:', error);

      setCommentErrors((previous) => ({
        ...previous,
        [postId]: error.message || 'Unable to add comment.'
      }));
    } finally {
      setSubmittingPostId(null);
    }
  }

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

              <div className="mt-5 border-t border-green-100 pt-4">
                <h2 className="mb-3 font-semibold text-green-800">
                  Comments ({(comments[post.id] || []).length})
                </h2>

                <div className="mb-4 space-y-3">
                  {(comments[post.id] || []).map((comment) => (
                    <div
                      key={comment.id}
                      className="rounded-lg bg-green-50 p-3"
                    >
                      <p className="whitespace-pre-wrap text-gray-700">
                        {comment.content}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {new Date(comment.created_at).toLocaleString()}
                      </p>
                    </div>
                  ))}

                  {(comments[post.id] || []).length === 0 && (
                    <p className="text-sm text-gray-400">
                      No comments yet. Start the conversation!
                    </p>
                  )}
                </div>

                <textarea
                  value={commentInputs[post.id] || ''}
                  onChange={(event) => {
                    setCommentInputs((previous) => ({
                      ...previous,
                      [post.id]: event.target.value
                    }));

                    setCommentErrors((previous) => ({
                      ...previous,
                      [post.id]: ''
                    }));
                  }}
                  placeholder="Write a comment..."
                  rows="2"
                  maxLength="500"
                  className="w-full rounded-lg border border-green-200 p-3 outline-none focus:border-green-500"
                />

                {commentErrors[post.id] && (
                  <p className="mt-2 text-sm text-red-600">
                    {commentErrors[post.id]}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => handleAddComment(post.id)}
                  disabled={submittingPostId === post.id}
                  className="mt-3 rounded-lg bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 disabled:opacity-60"
                >
                  {submittingPostId === post.id
                    ? 'Submitting...'
                    : 'Add Comment'}
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CommunityFeed;
