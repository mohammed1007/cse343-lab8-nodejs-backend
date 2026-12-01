import express from 'express';

// Data lives in arrays and resets when the server restarts.
export function createApp() {
  const app = express();
  const posts = [];
  const comments = [];
  let nextPostId = 1;
  let nextCommentId = 1;
  app.use(express.json());

  const findPost = (req, res, next) => {
    const post = posts.find(item => String(item.id) === req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    req.post = post;
    next();
  };
  const isText = value => typeof value === 'string' && value.trim().length > 0;

  app.get('/posts', (req, res) => res.json(posts));
  app.get('/posts/:id', findPost, (req, res) => res.json(req.post));
  app.post('/posts', (req, res) => {
    const { name, content } = req.body ?? {};
    if (!isText(name) || !isText(content)) {
      return res.status(400).json({ error: 'name and content must be non-empty strings' });
    }
    const post = { id: nextPostId++, name: name.trim(), content: content.trim() };
    posts.push(post);
    res.location(`/posts/${post.id}`).status(201).json(post);
  });
  app.put('/posts/:id', findPost, (req, res) => {
    const { name, content } = req.body ?? {};
    if (!isText(name) || !isText(content)) {
      return res.status(400).json({ error: 'name and content must be non-empty strings' });
    }
    req.post.name = name.trim();
    req.post.content = content.trim();
    res.json(req.post);
  });
  app.delete('/posts/:id', findPost, (req, res) => {
    posts.splice(posts.indexOf(req.post), 1);
    for (let i = comments.length - 1; i >= 0; i--) {
      if (comments[i].postId === req.post.id) comments.splice(i, 1);
    }
    res.status(204).end();
  });
  app.get('/posts/:id/comments', findPost, (req, res) => {
    res.json(comments.filter(comment => comment.postId === req.post.id));
  });
  app.post('/posts/:id/comments', findPost, (req, res) => {
    const { comment } = req.body ?? {};
    if (!isText(comment)) {
      return res.status(400).json({ error: 'comment must be a non-empty string' });
    }
    const entry = { id: nextCommentId++, postId: req.post.id, comment: comment.trim() };
    comments.push(entry);
    res.status(201).json(entry);
  });
  app.use((req, res) => res.status(404).json({ error: 'Endpoint not found' }));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
    const status = error.status >= 400 && error.status < 500 ? error.status : 500;
    res.status(status).json({ error: status === 500 ? 'Internal server error' : error.message });
  });
  return app;
}
