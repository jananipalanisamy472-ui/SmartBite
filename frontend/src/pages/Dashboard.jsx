import { Link } from "react-router-dom";
import React from "react";
import {
  LayoutDashboard,
  Utensils,
  ShoppingCart,
  ClipboardList,
  Users,
  LogOut,
  Wallet,
  TrendingUp
} from "lucide-react";

function Dashboard() {
  return (
    <div style={{
      display: "flex",
      minHeight: "100vh",
      fontFamily: "Arial, sans-serif",
      background: "#f7f4fb"
    }}>

      {/* Sidebar */}
      <aside style={{
        width: "240px",
        background: "#35244d",
        color: "white",
        padding: "25px"
      }}>
        <h2 style={{ marginBottom: "35px" }}>SmartBite</h2>

        <p>🏠 Dashboard</p>
        <Link
  to="/menu"
  style={{
    display: "block",
    marginTop: "25px",
    color: "white",
    textDecoration: "none"
  }}
>
  🍽️ Menu
</Link>
        
<Link
  to="/orders"
  style={{
    display: "block",
    marginTop: "25px",
    color: "white",
    textDecoration: "none"
  }}
>
  🛒 Orders
</Link>

        <p style={{ marginTop: "25px" }}>📋 Food Management</p>
        <p style={{ marginTop: "25px" }}>👥 Students</p>
        <p style={{ marginTop: "25px" }}>💰 Payments</p>

        <p style={{ marginTop: "80px" }}>↪ Logout</p>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, padding: "35px" }}>

        <h1 style={{ color: "#35244d" }}>
          Welcome to SmartBite!
        </h1>

        <p style={{ color: "#777", marginTop: "10px" }}>
          Smart Canteen & Hostel Food Management System
        </p>

        {/* Statistics */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(180px, 1fr))",
          gap: "20px",
          marginTop: "35px"
        }}>

          {[
            ["Total Orders", "125"],
            ["Today's Revenue", "₹12,500"],
            ["Available Meals", "18"],
            ["Registered Students", "250"]
          ].map((item, index) => (
            <div key={index} style={{
              background: "white",
              padding: "25px",
              borderRadius: "15px",
              boxShadow: "0 3px 15px #ddd"
            }}>
              <h3 style={{ color: "#777" }}>{item[0]}</h3>
              <h1 style={{
                color: "#9271bd",
                marginTop: "15px"
              }}>
                {item[1]}
              </h1>
            </div>
          ))}

        </div>

        <div style={{
          background: "white",
          padding: "25px",
          borderRadius: "15px",
          marginTop: "30px"
        }}>
          <h2>Recent Activity</h2>
          <p style={{ marginTop: "20px" }}>
            Welcome to your SmartBite dashboard.
          </p>
          <p style={{ marginTop: "10px" }}>
            Your canteen management starts here!
          </p>
        </div>

      </main>
    </div>
  );
}

export default Dashboard;
