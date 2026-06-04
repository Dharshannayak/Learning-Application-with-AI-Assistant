import React from 'react';
import {BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import NotfoundPage from './pages/Notfound/NotfoundPage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import DashboardPage from './pages/Dashboard/DashboardPage';
import DocumentlistPage from './pages/Documents/DocumentlistPage';
import FlashcardlistPages from './pages/FlashCard/FlashcardlistPages';
import FlashcardPage from './pages/FlashCard/FlashcardPage';
import ProfilePage from './pages/Profile/ProfilePage';
import QuizetakePage from './pages/Quizzes/QuizetakePage';
import QuizzesresultPage from './pages/Quizzes/QuizzesresultPage';
import DocumentdetailPage from './pages/Documents/DocumentdetailPage';
import { useAuth } from './context/AuthContext';
const App = () => {
  const {isAuthenticated,loading} = useAuth()
  
if (loading){
  return (
    <div className="flex items-center justify-center h-screen">
    <p>Loading...</p>
    </div>
  );
}

 return(
   <Router>
    <Routes>
        <Route
          path="/"
          element={
            isAuthenticated? (
            <Navigate to="/dashboard" replace />
           ) : (
            <Navigate to="/login" replace /> 
           )
         }
        />
      <Route path="/login" element={<LoginPage/>} />
      <Route path="/RegisterPage" element={<RegisterPage/>} />

      {/*Protected Routes*/}
      <Route element={<ProtectedRoute/>}>
      <Route path="/dashboard" element={<DashboardPage/>}/>
      <Route path="/documents" element={<DocumentlistPage/>}/>
      <Route path="/documents/:id" element={<DocumentdetailPage/>}/>
      <Route path="/flashcard" element={<FlashcardlistPages/>}/>               
      <Route path="/documents/:id/flashcard" element={<FlashcardPage/>}/>
      <Route path="/quizzes/:quizId" element={<QuizetakePage/>}/>
      <Route path="/quizzes/:quizId/results" element={<QuizzesresultPage/>}/>
      <Route path="/profile" element={<ProfilePage/>}/>
      </Route>


      <Route path="*" element={<NotfoundPage/>}/>
      </Routes>
   </Router>
 );
}
export default App