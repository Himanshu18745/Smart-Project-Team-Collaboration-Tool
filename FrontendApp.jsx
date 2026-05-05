// --- FrontendApp.jsx ---
import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate, useParams, NavLink } from 'react-router-dom';
import axios from 'axios';
import Cookies from 'js-cookie';
import { io } from 'socket.io-client';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { FolderKanban, LayoutDashboard, Settings, LogOut, Menu, Search, Bell, Plus, Folder, Clock, CheckCircle2, Users, Calendar, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

// --- API ---
const api = axios.create({ baseURL: 'http://localhost:5000/api' });
api.interceptors.request.use((config) => {
  const token = Cookies.get('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// --- CONTEXT ---
export const AuthContext = createContext();
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      if (Cookies.get('token')) {
        try {
          const { data } = await api.get('/auth/me');
          setUser(data);
        } catch (error) { Cookies.remove('token'); }
      }
      setLoading(false);
    };
    fetchUser();
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    Cookies.set('token', data.token, { expires: 30 });
    setUser(data);
  };
  const register = async (name, email, password, role) => {
    const { data } = await api.post('/auth/register', { name, email, password, role });
    Cookies.set('token', data.token, { expires: 30 });
    setUser(data);
  };
  const logout = () => { Cookies.remove('token'); setUser(null); };

  return <AuthContext.Provider value={{ user, login, register, logout, loading }}>{!loading && children}</AuthContext.Provider>;
};

// --- COMPONENTS ---
const Sidebar = () => {
  const { logout } = useContext(AuthContext);
  return (
    <aside className="w-64 bg-white border-r border-gray-200 hidden md:flex md:flex-col shadow-sm">
      <div className="h-16 flex items-center px-6 border-b border-gray-200">
        <FolderKanban className="w-8 h-8 text-indigo-600 mr-3" />
        <span className="text-xl font-bold text-gray-800">CollabApp</span>
      </div>
      <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        <NavLink to="/" className={({ isActive }) => `flex items-center px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}>
          <LayoutDashboard className="w-5 h-5 mr-3" /><span className="font-medium">Dashboard</span>
        </NavLink>
      </nav>
      <div className="p-4 border-t border-gray-200">
        <button onClick={logout} className="flex items-center w-full px-4 py-3 text-gray-600 rounded-lg hover:bg-red-50 hover:text-red-600 transition-colors">
          <LogOut className="w-5 h-5 mr-3" /><span className="font-medium">Logout</span>
        </button>
      </div>
    </aside>
  );
};

const Navbar = () => {
  const { user } = useContext(AuthContext);
  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 sm:px-6 z-10 shadow-sm">
      <div className="flex items-center flex-1">
        <button className="md:hidden text-gray-500 hover:text-gray-700 mr-4"><Menu className="w-6 h-6" /></button>
        <div className="max-w-md w-full hidden sm:block relative">
          <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Search..." className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
      </div>
      <div className="flex items-center space-x-4">
        <button className="relative text-gray-500 hover:text-indigo-600 transition-colors">
          <Bell className="w-6 h-6" />
          <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
        </button>
        <div className="flex items-center space-x-3 border-l border-gray-200 pl-4">
          <div className="hidden md:block text-right">
            <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
            <p className="text-xs text-gray-500">{user?.role}</p>
          </div>
          <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold">{user?.name?.charAt(0).toUpperCase()}</div>
        </div>
      </div>
    </header>
  );
};

const Layout = ({ children }) => (
  <div className="flex h-screen bg-gray-50 overflow-hidden">
    <Sidebar />
    <div className="flex flex-col flex-1 overflow-hidden">
      <Navbar />
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  </div>
);

const KanbanBoard = ({ tasks, updateTaskStatus }) => {
  const columns = {
    'To Do': tasks.filter(t => t.status === 'To Do'),
    'In Progress': tasks.filter(t => t.status === 'In Progress'),
    'Done': tasks.filter(t => t.status === 'Done')
  };
  const onDragEnd = (result) => {
    if (!result.destination) return;
    if (result.destination.droppableId !== result.source.droppableId) {
      updateTaskStatus(result.draggableId, result.destination.droppableId);
    }
  };
  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex flex-col md:flex-row gap-6 h-full min-h-[500px]">
        {Object.entries(columns).map(([columnId, columnTasks]) => (
          <div key={columnId} className="flex-1 min-w-[300px] flex flex-col bg-gray-50/50 rounded-xl border border-gray-200">
            <div className="p-4 border-b border-gray-200 flex justify-between bg-gray-100/50 rounded-t-xl">
              <h3 className="font-semibold text-gray-700">{columnId}</h3>
              <span className="bg-white text-gray-600 text-xs font-medium px-2 py-1 rounded-full">{columnTasks.length}</span>
            </div>
            <Droppable droppableId={columnId}>
              {(provided) => (
                <div ref={provided.innerRef} {...provided.droppableProps} className="flex-1 p-4 space-y-4 overflow-y-auto">
                  {columnTasks.map((task, index) => (
                    <Draggable key={task._id} draggableId={task._id} index={index}>
                      {(provided, snapshot) => (
                        <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} className={`bg-white p-4 rounded-xl shadow-sm border ${snapshot.isDragging ? 'border-indigo-500 shadow-md transform scale-[1.02]' : 'border-gray-200 hover:border-gray-300'} transition-all`}>
                          <h4 className="font-medium text-gray-900 mb-2">{task.title}</h4>
                          <div className="flex justify-between items-center mt-4">
                            <span className="text-xs px-2 py-1 bg-gray-100 rounded-md font-medium">{task.priority}</span>
                          </div>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </div>
        ))}
      </div>
    </DragDropContext>
  );
};

// --- PAGES ---
const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">Sign in</h2>
      </div>
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl sm:rounded-xl sm:px-10">
          <form onSubmit={async (e) => { e.preventDefault(); await login(email, password); navigate('/'); }} className="space-y-6">
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" className="w-full px-3 py-2 border rounded-md" />
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="w-full px-3 py-2 border rounded-md" />
            <button type="submit" className="w-full py-2 px-4 bg-indigo-600 text-white rounded-md">Sign in</button>
          </form>
          <Link to="/register" className="mt-4 block text-center text-sm text-indigo-600">Register instead</Link>
        </div>
      </div>
    </div>
  );
};

const Register = () => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'Member' });
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md"><h2 className="text-center text-3xl font-extrabold text-gray-900">Register</h2></div>
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md bg-white py-8 px-4 shadow-xl sm:rounded-xl sm:px-10">
        <form onSubmit={async (e) => { e.preventDefault(); await register(formData.name, formData.email, formData.password, formData.role); navigate('/'); }} className="space-y-6">
          <input type="text" placeholder="Name" required onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 border rounded-md" />
          <input type="email" placeholder="Email" required onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-3 py-2 border rounded-md" />
          <input type="password" placeholder="Password" required onChange={e => setFormData({...formData, password: e.target.value})} className="w-full px-3 py-2 border rounded-md" />
          <button type="submit" className="w-full py-2 px-4 bg-indigo-600 text-white rounded-md">Sign Up</button>
        </form>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const [projects, setProjects] = useState([]);
  useEffect(() => { api.get('/projects').then(res => setProjects(res.data)); }, []);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {projects.map(p => (
          <Link key={p._id} to={`/project/${p._id}`} className="bg-white p-6 rounded-xl shadow-sm block hover:shadow-md">
            <h3 className="text-xl font-bold text-indigo-600">{p.title}</h3>
            <p className="text-gray-500">{p.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

const ProjectDetails = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  
  useEffect(() => {
    Promise.all([api.get(`/projects/${id}`), api.get(`/tasks/project/${id}`)])
      .then(([pRes, tRes]) => { setProject(pRes.data); setTasks(tRes.data); });
      
    const socket = io('http://localhost:5000');
    socket.emit('join_project', id);
    socket.on('task_updated', updated => setTasks(prev => prev.map(t => t._id === updated._id ? updated : t)));
    return () => socket.disconnect();
  }, [id]);

  const updateTaskStatus = async (taskId, status) => {
    await api.put(`/tasks/${taskId}`, { status });
  };

  if (!project) return <div>Loading...</div>;
  return (
    <div className="flex flex-col h-full space-y-6">
      <h1 className="text-2xl font-bold">{project.title}</h1>
      <div className="flex-1 overflow-x-auto min-h-0"><KanbanBoard tasks={tasks} updateTaskStatus={updateTaskStatus} /></div>
    </div>
  );
};

const ProtectedRoute = ({ children }) => {
  const { user } = useContext(AuthContext);
  return user ? <Layout>{children}</Layout> : <Navigate to="/login" replace />;
};

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/project/:id" element={<ProtectedRoute><ProjectDetails /></ProtectedRoute>} />
      </Routes>
    </Router>
  );
}
