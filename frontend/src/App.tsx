import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Layout } from 'antd'
import AppLayout from './components/AppLayout'
import Dashboard from './pages/Dashboard'
import Rooms from './pages/Rooms'
import Orders from './pages/Orders'
import Finance from './pages/Finance'

const { Content } = Layout

function App() {
  return (
    <BrowserRouter>
      <AppLayout>
        <Content style={{ padding: '24px', minHeight: 'calc(100vh - 64px)' }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/rooms" element={<Rooms />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/finance" element={<Finance />} />
          </Routes>
        </Content>
      </AppLayout>
    </BrowserRouter>
  )
}

export default App
