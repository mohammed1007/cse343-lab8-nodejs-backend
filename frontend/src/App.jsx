import React, { useState, useEffect } from 'react';
import PostList from './components/PostList';
import NewPostForm from './components/NewPostForm';
import SinglePostView from './components/SinglePostView';
import NewCommentForm from './components/NewCommentForm';
import { getAllPosts, getPostDetails, createNewPost, createNewComment, updatePost, deletePost } from './api/api';

export default function App() {
  const [posts, setPosts] = useState([]);
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ name: '', content: '' });

  useEffect(() => {
    let active = true;
    getAllPosts().then(data => { if (active) setPosts(data); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);

  async function perform(action) {
    setError('');
    setBusy(true);
    try {
      await action();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  const selectPost = id => perform(async () => {
    const details = await getPostDetails(id);
    setPost(details.post);
    setComments(details.comments);
    setEditing(false);
  });
  const createPost = data => perform(async () => {
    await createNewPost(data);
    setPosts(await getAllPosts());
  });
  const createComment = data => perform(async () => {
    await createNewComment(post.id, data);
    setComments((await getPostDetails(post.id)).comments);
  });
  const saveEdit = event => {
    event.preventDefault();
    perform(async () => {
      const updated = await updatePost(post.id, draft);
      setPost(updated);
      setPosts(items => items.map(item => item.id === updated.id ? updated : item));
      setEditing(false);
    });
  };
  const removePost = () => perform(async () => {
    await deletePost(post.id);
    setPosts(items => items.filter(item => item.id !== post.id));
    setPost(null);
    setComments([]);
  });

  return (
    <main style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
      <h1>Mini-Twitter</h1>
      <p>Lab 8 - Express REST API</p>
      {error && <p role="alert" style={{ color: '#b00020' }}>{error}</p>}
      {busy && <p role="status">Working...</p>}
      <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        {!post ? <>
          <NewPostForm onCreatePost={createPost} />
          <PostList posts={posts} onSelectPost={selectPost} />
          {posts.length === 0 && <p>No posts yet. Create the first post above.</p>}
        </> : <>
          <button onClick={() => { setPost(null); setError(''); setEditing(false); }}>&larr; Back to Posts</button>
          <SinglePostView post={post} comments={comments} />
          {editing ? <form onSubmit={saveEdit}>
            <h3>Edit Post</h3>
            <label>Title<input required value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
            <label>Content<textarea required value={draft.content} onChange={e => setDraft({ ...draft, content: e.target.value })} /></label>
            <button type="submit">Save Changes</button>{' '}
            <button type="button" onClick={() => setEditing(false)}>Cancel</button>
          </form> : <>
            <button onClick={() => { setDraft({ name: post.name, content: post.content }); setEditing(true); }}>Edit Post</button>{' '}
            <button onClick={removePost}>Delete Post</button>
          </>}
          <NewCommentForm onCreateComment={createComment} />
        </>}
      </fieldset>
    </main>
  );
}
