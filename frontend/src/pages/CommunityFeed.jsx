
import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import leafImage from '../assets/leaf_like.png';
import './CommunityFeed.css';

function CommunityFeed() {
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commentErrors, setCommentErrors] = useState({});
  const [submittingPostId, setSubmittingPostId] = useState(null);

  const [likes, setLikes] = useState({});
  const [userLikes, setUserLikes] = useState([]);
  const [likeErrors, setLikeErrors] = useState({});
  const [processingLikeId, setProcessingLikeId] = useState(null);

  // Leaf animation states
  const [showLeaf, setShowLeaf] = useState(false);
  const [leafAnimationKey, setLeafAnimationKey] = useState(0);
  const leafTimerRef = useRef(null);

  // Clear the animation timer when the component is removed
  useEffect(() => {
    return () => {
      if (leafTimerRef.current) {
        clearTimeout(leafTimerRef.current);
      }
    };
  }, []);

  // Show the leaf animation
  function triggerLeafAnimation() {
    if (leafTimerRef.current) {
      clearTimeout(leafTimerRef.current);
    }

    setLeafAnimationKey((previous) => previous + 1);
    setShowLeaf(true);

    leafTimerRef.current = setTimeout(() => {
      setShowLeaf(false);
    }, 1300);
  }

  useEffect(() => {
    async function fetchCommunityData() {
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

        // Fetch all likes
        const { data: likeData, error: likeError } = await supabase
          .from('post_likes')
          .select('*');

        if (likeError) throw likeError;

        const likeCounts = {};

        (likeData || []).forEach((like) => {
          likeCounts[like.post_id] =
            (likeCounts[like.post_id] || 0) + 1;
        });

        setLikes(likeCounts);

        // Identify posts liked by the current user
        const {
          data: { user },
          error: userError
        } = await supabase.auth.getUser();

        if (userError) throw userError;

        setUserLikes(
          user
            ? (likeData || [])
                .filter((like) => like.user_id === user.id)
                .map((like) => like.post_id)
            : []
        );

      } catch (error) {
        console.error('Error fetching community data:', error);
        setError('Unable to load community posts, comments or likes.');
      } finally {
        setLoading(false);
      }
    }

    fetchCommunityData();
  }, []);

  // Like / Unlike a post
  async function handleLike(postId) {
    if (processingLikeId) return;

    setProcessingLikeId(postId);
    setLikeErrors((previous) => ({
      ...previous,
      [postId]: ''
    }));

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Please log in to like posts.');

      const alreadyLiked = userLikes.includes(postId);

      if (alreadyLiked) {
        // Unlike
        const { error } = await supabase
          .from('post_likes')
          .delete()
          .eq('post_id', postId)
          .eq('user_id', user.id);

        if (error) throw error;

        setUserLikes((previous) =>
          previous.filter((id) => id !== postId)
        );

        setLikes((previous) => ({
          ...previous,
          [postId]: Math.max((previous[postId] || 0) - 1, 0)
        }));

      } else {
        // Like
        const { error } = await supabase
          .from('post_likes')
          .insert({
            post_id: postId,
            user_id: user.id
          });

        if (error) throw error;

        setUserLikes((previous) => [...previous, postId]);

        setLikes((previous) => ({
          ...previous,
          [postId]: (previous[postId] || 0) + 1
        }));

        // Show leaf only after a successful Like
        triggerLeafAnimation();
      }

    } catch (error) {
      console.error('Error updating like:', error);

      setLikeErrors((previous) => ({
        ...previous,
        [postId]: error.message || 'Unable to update like.'
      }));
    } finally {
      setProcessingLikeId(null);
    }
  }

  // Add a comment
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
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser();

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

      {/* Leaf animation overlay */}
      {showLeaf && (
        <div className="leaf-pop-overlay" aria-hidden="true">
          <img
            key={leafAnimationKey}
            src={leafImage}
            alt=""
            className="leaf-pop-image"
          />
        </div>
      )}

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

              {/* Like section */}
              <div className="mt-4 border-t border-green-100 pt-4">
                <button
                  type="button"
                  onClick={() => handleLike(post.id)}
                  disabled={processingLikeId === post.id}
                  className={`rounded-lg px-4 py-2 font-medium transition disabled:opacity-60 ${
                    userLikes.includes(post.id)
                      ? 'bg-red-100 text-red-600 hover:bg-red-200'
                      : 'bg-green-100 text-green-700 hover:bg-green-200'
                  }`}
                >
                  {userLikes.includes(post.id) ? '❤️ Unlike' : '🤍 Like'}
                </button>

                <span className="ml-3 text-sm text-gray-600">
                  {likes[post.id] || 0}{' '}
                  {(likes[post.id] || 0) === 1 ? 'Like' : 'Likes'}
                </span>

                {likeErrors[post.id] && (
                  <p className="mt-2 text-sm text-red-600">
                    {likeErrors[post.id]}
                  </p>
                )}
              </div>

              {/* Comment section */}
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
