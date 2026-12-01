// Vite proxies /api to the Express backend in development.
const API_URL = import.meta.env?.VITE_API_URL || '/api';

async function request(path, options = {}) {
  try {
    const response = await fetch(`${API_URL}${path}`, options);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || `Request failed (${response.status})`);
    }
    return response.status === 204 ? null : await response.json();
  } catch (error) {
    console.error('API request failed:', error);
    throw error;
  }
}

const jsonOptions = (method, body) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const getAllPosts = async () => await request('/posts');
export const getPostDetails = async postId => {
  const id = encodeURIComponent(postId);
  const post = await request(`/posts/${id}`);
  const comments = await request(`/posts/${id}/comments`);
  return { post, comments };
};
export const createNewPost = async data => await request('/posts', jsonOptions('POST', data));
export const createNewComment = async (postId, data) =>
  await request(`/posts/${encodeURIComponent(postId)}/comments`, jsonOptions('POST', data));
export const updatePost = async (postId, data) =>
  await request(`/posts/${encodeURIComponent(postId)}`, jsonOptions('PUT', data));
export const deletePost = async postId =>
  await request(`/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' });
