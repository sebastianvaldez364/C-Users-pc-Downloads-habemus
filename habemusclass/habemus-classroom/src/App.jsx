import './App.css'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Horarios from './pages/Horarios'
import Clases from './pages/Clases'
import CursoPagina from './pages/CursoPagina'
import Cursos from './pages/Cursos'
import Tareas from './pages/Tareas'
import TareaDetalle from './pages/TareaDetalle'
import EntregasDocente from './pages/EntregasDocente'
import Apoyo from './pages/Apoyo'
import ApoyoDetalle from './pages/ApoyoDetalle' // NUEVO
import Ajustes from './pages/Ajustes'
import Login from './pages/Login'
import Registro from './pages/Registro'
import AdminPanel from './pages/AdminPanel'
import { useAuth } from './context/AuthContext'

function RutasProtegidas() {
  const { usuario, cargando } = useAuth()

  if (cargando) return <main aria-live="polite">Cargando sesión...</main>
  if (!usuario) return <Navigate to="/login" replace />

  // El administrador utiliza únicamente su panel de control.
  if (usuario.es_admin) {
    return (
      <>
        <Navbar />
        <Routes>
          <Route path="/administracion" element={<AdminPanel />} />
          <Route path="*" element={<Navigate to="/administracion" replace />} />
        </Routes>
      </>
    )
  }

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/horarios" element={<Horarios />} />
        <Route path="/clases" element={<Clases />} />
        <Route path="/clases/:id" element={<CursoPagina />} />
        <Route path="/cursos" element={<Cursos />} />
        <Route path="/tareas" element={<Tareas />} />
        <Route path="/tareas/:id" element={<TareaDetalle />} />
        <Route
          path="/tareas/:id/entregas"
          element={usuario.es_docente ? <EntregasDocente /> : <Navigate to="/tareas" replace />}
        />
        <Route path="/apoyo" element={<Apoyo />} />
        {/* NUEVO: detalle de un material de apoyo */}
        <Route path="/apoyo/:id" element={<ApoyoDetalle />} />
        <Route path="/configuracion" element={<Ajustes />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

function App() {
  const { usuario, cargando } = useAuth()
  const destino = usuario?.es_admin ? '/administracion' : '/'

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={cargando ? <main>Cargando...</main> : usuario ? <Navigate to={destino} replace /> : <Login />}
        />
        <Route
          path="/registro"
          element={cargando ? <main>Cargando...</main> : usuario ? <Navigate to={destino} replace /> : <Registro />}
        />
        <Route path="/*" element={<RutasProtegidas />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
