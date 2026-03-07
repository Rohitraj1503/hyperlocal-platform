import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import CustomerPortal from './pages/CustomerPortal';
import MerchantTerminal from './pages/MerchantTerminal';
import RiderDispatch from './pages/RiderDispatch';
import OrderConfirmation from './pages/OrderConfirmation';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/customer" element={<CustomerPortal />} />
        <Route path="/order-confirmation" element={<OrderConfirmation />} />
        <Route path="/merchant" element={<MerchantTerminal />} />
        <Route path="/merchant/:tab" element={<MerchantTerminal />} />
        <Route path="/rider" element={<RiderDispatch />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
