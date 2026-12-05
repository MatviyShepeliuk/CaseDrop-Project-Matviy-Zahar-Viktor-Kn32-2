// Сторінка 404 (Студент 1 — Frontend)
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="page notfound">
      <b>404</b>
      <h1>Сторінку не знайдено</h1>
      <p className="muted">Схоже, цей кейс уже хтось відкрив 🙂</p>
      <Link to="/" className="btn btn--primary">До кейсів</Link>
    </div>
  );
}
