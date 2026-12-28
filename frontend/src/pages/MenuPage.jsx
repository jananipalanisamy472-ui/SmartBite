
import React from "react";

const menuItems = [
  { id: 1, name: "Veg Meals", category: "Lunch", price: 80, status: "Available" },
  { id: 2, name: "Chicken Biriyani", category: "Lunch", price: 120, status: "Available" },
  { id: 3, name: "Idli & Sambar", category: "Breakfast", price: 40, status: "Available" },
  { id: 4, name: "Dosa", category: "Breakfast", price: 50, status: "Unavailable" },
  { id: 5, name: "Fried Rice", category: "Dinner", price: 100, status: "Available" }
];

function MenuPage() {
  return (
    <div style={{
      minHeight: "100vh",
      padding: "35px",
      background: "#f7f4fb",
      fontFamily: "Arial, sans-serif"
    }}>
      <h1 style={{ color: "#35244d" }}>Food Menu</h1>
      <p style={{ color: "#777", marginTop: "10px" }}>
        Manage canteen food items and availability.
      </p>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "20px",
        marginTop: "30px"
      }}>
        {menuItems.map((item) => (
          <div key={item.id} style={{
            background: "white",
            padding: "25px",
            borderRadius: "15px",
            boxShadow: "0 3px 15px #ddd"
          }}>
            <h2 style={{ color: "#9271bd" }}>{item.name}</h2>
            <p style={{ marginTop: "12px" }}>Category: {item.category}</p>
            <h3 style={{ marginTop: "12px" }}>₹{item.price}</h3>
            <p style={{
              marginTop: "12px",
              color: item.status === "Available" ? "green" : "red"
            }}>
              {item.status}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MenuPage;
