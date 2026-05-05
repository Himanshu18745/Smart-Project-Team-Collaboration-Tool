import React from 'react'
import ReactDOM from 'react-dom/client'
import FrontendApp, { AuthProvider } from './FrontendApp.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <FrontendApp />
  </AuthProvider>
)
