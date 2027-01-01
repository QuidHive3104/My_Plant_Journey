
import { useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import leafImage from '../assets/leaf_like.png';
import './CommunityFeed.css';

const CATEGORIES = [
  'Plant Care',
  'Gardening Tips',
  'Pests & Diseases',
  'Harvesting'
];

function CommunityFeed() {
  const navigate = useNavigate();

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

  // User profile information
  const [userProfiles, setUserProfiles] = useState({});
  const [currentUserId, setCurrentUserId] = useState(null);

  // KAN-134: Search, sorting and user-level filtering
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedLevel, setSelectedLevel] = useState('All');

  // KAN-135: Category filtering
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Delete comment menu
  const [deletingCommentId, setDeletingCommentId] = useState(null);
  const [openCommentMenuId, setOpenCommentMenuId] = useState(null);
  const commentMenuRef = useRef(null);

  // Delete post menu
  const [deletingPostId, setDeletingPostId] = useState(null);
  const [openPostMenuId, setOpenPostMenuId] = useState(null);
  const postMenuRef = useRef(null);

  // Leaf animation states
  const [showLeaf, setShowLeaf] = useState(false);
  const [leafAnimationKey, setLeafAnimationKey] = useState(0);
  const leafTimerRef = useRef(null);

  // Clear animation timer when component is removed
  useEffect(() => {
    return () => {
      if (leafTimerRef.current) {
        clearTimeout(leafTimerRef.current);
      }
    };
  }, []);

  // Close comment and post menus when clicking outside
  useEffect(() => {
    if (!openCommentMenuId && !openPostMenuId) return;

    function handleOutsideClick(event) {
      if (
        openCommentMenuId &&
        commentMenuRef.current &&
        !commentMenuRef.current.contains(event.target)
      ) {
        setOpenCommentMenuId(null);
      }

      if (
        openPostMenuId &&
        postMenuRef.current &&
        !postMenuRef.current.contains(event.target)
      ) {
        setOpenPostMenuId(null);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [openCommentMenuId, openPostMenuId]);

  // Show leaf animation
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

  // Fetch posts, comments, likes and usernames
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

        const postsList = postData || [];
        setPosts(postsList);

        const { data: commentData, error: commentError } = await supabase
          .from('comments')
          .select('*')
          .order('created_at', { ascending: true });

        if (commentError) throw commentError;

        const commentsList = commentData || [];
        const groupedComments = {};

        commentsList.forEach((comment) => {
          if (!groupedComments[comment.post_id]) {
            groupedComments[comment.post_id] = [];
          }

          groupedComments[comment.post_id].push(comment);
        });

        setComments(groupedComments);

        // Fetch usernames, profile pictures and user levels
        const userIds = [
          ...new Set([
            ...postsList.map((post) => post.user_id),
            ...commentsList.map((comment) => comment.user_id)
          ].filter(Boolean))
        ];

        if (userIds.length > 0) {
          const { data: userData, error: userError } = await supabase
            .from('public_profiles')
            .select('id, username, avatar_url, level')
            .in('id', userIds);

          if (userError) {
            console.error('Error fetching user profiles:', userError);
            setUserProfiles({});
          } else {
            const profiles = {};

            (userData || []).forEach((profile) => {
              profiles[String(profile.id)] = {
                ...profile,
                username: profile.username?.trim() || 'Gardener'
              };
            });

            setUserProfiles(profiles);

            const missingProfileIds = userIds.filter(
              (id) => !profiles[String(id)]
            );

            if (missingProfileIds.length > 0) {
              console.warn(
                'No visible users row found for these post/comment user IDs:',
                missingProfileIds
              );
            }
          }
        } else {
          setUserProfiles({});
        }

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

        // Identify posts liked by current user
        const {
          data: { user },
          error: userError
        } = await supabase.auth.getUser();

        if (userError) throw userError;

        setCurrentUserId(user?.id || null);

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

  // Available user levels
  const availableLevels = [
    ...new Set(
      Object.values(userProfiles)
        .map((profile) => profile.level)
        .filter(Boolean)
    )
  ];

  // KAN-134 and KAN-135: Search, filter and sort posts
  const filteredPosts = posts
    .filter((post) => {
      const username =
        userProfiles[String(post.user_id)]?.username || 'Gardener';

      const content = post.content || '';

      const search = searchTerm.trim().toLowerCase();

      const matchesSearch =
        content.toLowerCase().includes(search) ||
        username.toLowerCase().includes(search);

      const userLevel =
        userProfiles[String(post.user_id)]?.level || '';

      const matchesLevel =
        selectedLevel === 'All' ||
        userLevel === selectedLevel;

      // KAN-135: Match selected category
      const matchesCategory =
        selectedCategory === 'All' ||
        post.category === selectedCategory;

      return matchesSearch && matchesLevel && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.created_at) - new Date(b.created_at);
      }

      if (sortBy === 'most-liked') {
        return (likes[b.id] || 0) - (likes[a.id] || 0);
      }

      return new Date(b.created_at) - new Date(a.created_at);
    });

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

  // Delete a comment (only its author can delete it)
  async function handleDeleteComment(commentId, postId) {
    if (deletingCommentId) return;

    const confirmed = window.confirm(
      'Are you sure you want to delete this comment?'
    );

    if (!confirmed) return;

    setDeletingCommentId(commentId);

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Please log in first.');

      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId)
        .eq('user_id', user.id);

      if (error) throw error;

      setComments((previous) => ({
        ...previous,
        [postId]: (previous[postId] || []).filter(
          (comment) => comment.id !== commentId
        )
      }));

      setOpenCommentMenuId(null);

    } catch (error) {
      console.error('Error deleting comment:', error);
      alert(error.message || 'Unable to delete comment.');
    } finally {
      setDeletingCommentId(null);
    }
  }

  // Delete a post (only its author can delete it)
  async function handleDeletePost(postId) {
    if (deletingPostId) return;

    const confirmed = window.confirm(
      'Are you sure you want to delete this post?'
    );

    if (!confirmed) return;

    setDeletingPostId(postId);

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Please log in first.');

      // Delete only the current user's post
      const { error } = await supabase
        .from('community_posts')
        .delete()
        .eq('id', postId)
        .eq('user_id', user.id);

      if (error) throw error;

      // Remove the post from the screen
      setPosts((previous) =>
        previous.filter((post) => post.id !== postId)
      );

      // Remove its likes and comments from local state
      setLikes((previous) => {
        const updated = { ...previous };
        delete updated[postId];
        return updated;
      });

      setUserLikes((previous) =>
        previous.filter((id) => id !== postId)
      );

      setComments((previous) => {
        const updated = { ...previous };
        delete updated[postId];
        return updated;
      });

      setOpenPostMenuId(null);

    } catch (error) {
      console.error('Error deleting post:', error);
      alert(error.message || 'Unable to delete post.');
    } finally {
      setDeletingPostId(null);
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

        <p className="mb-4 text-gray-600">
          Share your gardening journey with the community!
        </p>

        {/* KAN-134 and KAN-135: Search and filters */}
        <div className="mb-6 space-y-3">

          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search posts or usernames..."
            aria-label="Search community posts"
            className="w-full rounded-xl border border-green-200 bg-white px-4 py-3 outline-none focus:border-green-500"
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

            {/* Sorting */}
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              aria-label="Sort community posts"
              className="w-full rounded-xl border border-green-200 bg-white px-4 py-3 outline-none focus:border-green-500"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="most-liked">Most Liked</option>
            </select>

            {/* User-level filter */}
            <select
              value={selectedLevel}
              onChange={(event) => setSelectedLevel(event.target.value)}
              aria-label="Filter posts by user level"
              className="w-full rounded-xl border border-green-200 bg-white px-4 py-3 outline-none focus:border-green-500"
            >
              <option value="All">All User Levels</option>

              {availableLevels.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>

            {/* KAN-135: Category filter */}
            <select
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
              aria-label="Filter posts by category"
              className="w-full rounded-xl border border-green-200 bg-white px-4 py-3 outline-none focus:border-green-500 sm:col-span-2"
            >
              <option value="All">All Categories</option>

              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

          </div>
        </div>

        {/* Create Post Button */}
        <button
          type="button"
          onClick={() => navigate('/create-post')}
          className="mb-6 flex w-full items-center justify-between rounded-xl bg-green-700 px-5 py-4 text-left text-white shadow-sm transition hover:bg-green-800"
        >
          <div>
            <span className="block text-lg font-semibold">
              ＋ Create a Post
            </span>

            <span className="mt-1 block text-sm text-green-100">
              Share your gardening experience with the community!
            </span>
          </div>

          <span className="text-2xl">🌱</span>
        </button>

        {loading && <p>Loading posts...</p>}

        {error && <p className="text-red-600">{error}</p>}

        {!loading && !error && filteredPosts.length === 0 && (
          <p className="rounded-lg bg-white p-6 text-gray-600">
            No posts found. Try changing your search or filters.
          </p>
        )}

        <div className="space-y-4">
          {filteredPosts.map((post) => {
            const postTags = Array.isArray(post.tags) ? post.tags : [];

            return (
              <article
                key={post.id}
                className="rounded-xl bg-white p-5 shadow-sm"
              >
                {/* Post author and options */}
                <div className="mb-3 flex items-center justify-between">

                  <div className="flex items-center gap-3">
                    {userProfiles[String(post.user_id)]?.avatar_url ? (
                      <img
                        src={userProfiles[String(post.user_id)].avatar_url}
                        alt="User avatar"
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-700">
                        <span className="font-semibold">
                          {(userProfiles[String(post.user_id)]?.username || '?')
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                      </div>
                    )}

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-green-800">
                          {userProfiles[String(post.user_id)]?.username || 'Gardener'}
                        </p>

                        <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-bold text-green-700">
                          {userProfiles[String(post.user_id)]?.level || 'BEGINNER'}
                        </span>
                      </div>

                      <p className="text-xs text-gray-400">
                        {new Date(post.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Three-dot Delete Post Menu */}
                  {post.user_id === currentUserId && (
                    <div
                      className="relative"
                      ref={
                        openPostMenuId === post.id
                          ? postMenuRef
                          : null
                      }
                    >
                      <button
                        type="button"
                        aria-label="Post options"
                        aria-expanded={openPostMenuId === post.id}
                        onClick={() =>
                          setOpenPostMenuId((currentId) =>
                            currentId === post.id ? null : post.id
                          )
                        }
                        className="rounded-full px-2 py-1 text-xl leading-none text-gray-500 hover:bg-green-100 hover:text-green-800"
                      >
                        ⋮
                      </button>

                      {openPostMenuId === post.id && (
                        <div className="absolute right-0 top-full z-30 mt-1 w-36 rounded-xl border border-gray-200 bg-white p-1 shadow-lg">
                          <button
                            type="button"
                            onClick={() => handleDeletePost(post.id)}
                            disabled={deletingPostId === post.id}
                            className="w-full rounded-lg px-4 py-2 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                          >
                            {deletingPostId === post.id
                              ? 'Deleting...'
                              : 'Delete'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* KAN-135: Category and topic tags */}
                {(post.category || postTags.length > 0) && (
                  <div className="mb-3 flex flex-wrap items-center gap-2">

                    {post.category && (
                      <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                        {post.category}
                      </span>
                    )}

                    {postTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs text-green-700"
                      >
                        #{tag}
                      </span>
                    ))}

                  </div>
                )}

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
                        {/* Comment author */}
                        <div className="mb-2 flex items-center gap-2">
                          {userProfiles[String(comment.user_id)]?.avatar_url ? (
                            <img
                              src={userProfiles[String(comment.user_id)].avatar_url}
                              alt="User avatar"
                              className="h-7 w-7 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-green-200 text-xs font-semibold text-green-800">
                              {(userProfiles[String(comment.user_id)]?.username || '?')
                                .charAt(0)
                                .toUpperCase()}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-green-800">
                              {userProfiles[String(comment.user_id)]?.username || 'Gardener'}
                            </p>

                            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
                              {userProfiles[String(comment.user_id)]?.level || 'BEGINNER'}
                            </span>
                          </div>
                        </div>

                        <p className="whitespace-pre-wrap text-gray-700">
                          {comment.content}
                        </p>

                        <div className="mt-2 flex items-center justify-between">
                          <p className="text-xs text-gray-400">
                            {new Date(comment.created_at).toLocaleString()}
                          </p>

                          {/* Three-dot Delete Comment Menu */}
                          {comment.user_id === currentUserId && (
                            <div
                              className="relative"
                              ref={
                                openCommentMenuId === comment.id
                                  ? commentMenuRef
                                  : null
                              }
                            >
                              <button
                                type="button"
                                aria-label="Comment options"
                                aria-expanded={openCommentMenuId === comment.id}
                                onClick={() =>
                                  setOpenCommentMenuId((currentId) =>
                                    currentId === comment.id ? null : comment.id
                                  )
                                }
                                className="rounded-full px-2 py-1 text-lg leading-none text-gray-500 hover:bg-green-100 hover:text-green-800"
                              >
                                ⋮
                              </button>

                              {openCommentMenuId === comment.id && (
                                <div className="absolute right-0 top-full z-20 mt-1 w-28 rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteComment(comment.id, post.id)
                                    }
                                    disabled={deletingCommentId === comment.id}
                                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
                                  >
                                    {deletingCommentId === comment.id
                                      ? 'Deleting...'
                                      : 'Delete'}
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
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
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default CommunityFeed;
