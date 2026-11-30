import { Link } from 'react-router-dom';
import { useDocumentMeta } from '../lib/useDocumentMeta';

export default function NotFound() {
  useDocumentMeta({ title: 'Not found', path: '/404' });
  return (
    <main id="main" className="notfound shell">
      <span className="label">404 / Off the installation</span>
      <h1 className="display">
        Nothing <span className="serif">here.</span>
      </h1>
      <p className="lead">This page doesn&rsquo;t exist — but the rest of the work does.</p>
      <Link to="/" className="btn btn-primary" data-cursor="link">
        Back to the start
      </Link>
    </main>
  );
}
