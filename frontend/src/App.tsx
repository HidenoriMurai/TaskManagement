import { Route, Routes } from 'react-router';
import BoardListPage from './pages/BoardListPage';
import BoardPage from './pages/BoardPage';

/** URL と画面の対応。 */
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<BoardListPage />} />
      <Route path="/boards/:boardId" element={<BoardPage />} />
      <Route path="*" element={<BoardListPage />} />
    </Routes>
  );
}
