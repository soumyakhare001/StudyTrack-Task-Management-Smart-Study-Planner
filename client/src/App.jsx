
import { useEffect, useState } from 'react';
import React from 'react';
import axios from 'axios';

import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import Home from './components/Home.jsx';
import ShowTask from './components/ShowTask.jsx';
import Signin from './components/Signin.jsx';
import Login from './components/Login.jsx';
import AddTask from './components/AddTask.jsx';
import EditTask from './components/EditTask.jsx';
import DeadlineManager from './components/Deadline.jsx';
import LandingPage from './components/LandingPage.jsx';
import ForgotPassword from "./components/ForgotPassword";
import VerifyResetOTP from "./components/VerifyResetOTP";
import ResetPassword from "./components/ResetPassword";
export const serverurl = "http://localhost:1000";

function EntryRoute() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    axios.get(`${serverurl}/api/check-auth`, {
      withCredentials: true
    })
      .then(() => setAuthenticated(true))
      .catch(() => setAuthenticated(false))
      .finally(() => setChecking(false));
  }, []);

  if (checking) return <p>Checking session...</p>;

  return authenticated
    ? <Navigate to="/home" replace />
    : <Navigate to="/landingpage" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/home" element={<Home />} />
        <Route path="/show" element={<ShowTask />} />
        <Route path="/signin" element={<Signin />} />
        <Route path="/login" element={<Login />} />
        <Route path="/addTask" element={<AddTask />} />
        <Route path="/edittask/:id" element={<EditTask />} />
        <Route path="/deadlines" element={<DeadlineManager />} />
        <Route path="/landingpage" element={<LandingPage />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route
          path="/verify-reset-otp"
          element={<VerifyResetOTP />}
        />
        <Route
  path="/reset-password"
  element={<ResetPassword />}
/>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
