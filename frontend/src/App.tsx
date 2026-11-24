import { Routes, Route } from "react-router";
import Login from "./login/Login";

function App() {
  return (
    <Routes>
      {/* endpoints for our different pages*/}
      <Route path="/" element={<Login />} />
    </Routes>
  );
}

export default App;
