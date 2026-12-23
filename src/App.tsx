import { Route, Routes } from 'react-router-dom'
import Home from './pages/home/Home'
import Compartido from './pages/compartido/Compartido'

function App() {
  return (
    <Routes>
      <Route path="/s/:id" element={<Compartido />} />
      <Route path="*" element={<Home />} />
    </Routes>
  )
}

export default App
