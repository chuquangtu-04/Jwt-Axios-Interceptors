// Author: TrungQuanDev: https://youtube.com/@trungquandev
import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import Login from '~/pages/Login'
import Dashboard from '~/pages/Dashboard'

const ProtectedRouters = () => {
  const user = JSON.parse(localStorage.getItem('userInfo'))
  if (!user) return <Navigate to='/login' replace={true}/>
  return <Outlet/>
}

const UnauthorizedRouters = () => {
  const user = JSON.parse(localStorage.getItem('userInfo'))
  if (!user) return <Outlet/>
  return <Navigate to='/dashboard' replace={true}/>
}
function App() {
  return (
    <Routes>
      <Route path='/' element={
        <Navigate to="/login" replace={true} />
      } />

      <Route element={<UnauthorizedRouters/>}>
        <Route path='/login' element={<Login />} />
      </Route>

      <Route element={<ProtectedRouters />}>
        <Route path='/dashboard' element={<Dashboard />} />
      </Route>
    </Routes>
  )
}

export default App
