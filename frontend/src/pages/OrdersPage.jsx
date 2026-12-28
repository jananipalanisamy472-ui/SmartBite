
import React from "react";

const orders = [
  { id: "ORD001", student: "Arun", food: "Veg Meals", quantity: 1, amount: 80, status: "Preparing" },
  { id: "ORD002", student: "Priya", food: "Chicken Biriyani", quantity: 2, amount: 240, status: "Ready" },
  { id: "ORD003", student: "Kumar", food: "Dosa", quantity: 2, amount: 100, status: "Delivered" },
  { id: "ORD004", student: "Divya", food: "Fried Rice", quantity: 1, amount: 100, status: "Preparing" }
];

function OrdersPage() {
  return (
    <div style={{
      minHeight: "100vh",
      padding: "35px",
      background: "#f7f4fb",
      fontFamily: "Arial, sans-serif"
    }}>
      <h1 style={{ color: "#35244d" }}>Order Management</h1>
      <p style={{ color: "#777", marginTop: "10px" }}>
        Track and manage student food orders.
      </p>

      <div style={{
        background: "white",
        padding: "25px",
        borderRadius: "15px",
        marginTop: "30px",
        overflowX: "auto"
      }}>
        <table style={{
          width: "100%",
          borderCollapse: "collapse",
          textAlign: "left"
        }}>
          <thead>
            <tr>
              {["Order ID", "Student", "Food", "Quantity", "Amount", "Status"].map((heading) => (
                <th key={heading} style={{
                  padding: "15px",
                  color: "#9271bd",
                  borderBottom: "2px solid #eee"
                }}>
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                {[order.id, order.student, order.food, order.quantity, `₹${order.amount}`].map((value, index) => (
                  <td key={index} style={{
                    padding: "15px",
                    borderBottom: "1px solid #eee"
                  }}>
                    {value}
                  </td>
                ))}

                <td style={{ padding: "15px", borderBottom: "1px solid #eee" }}>
                  <span style={{
                    color: order.status === "Delivered" ? "green" :
                      order.status === "Ready" ? "#d18a19" : "#9271bd",
                    fontWeight: "bold"
                  }}>
                    {order.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default OrdersPage;
