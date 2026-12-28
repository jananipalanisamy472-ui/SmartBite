
import React from "react";

const students = [
  { id: "STU001", name: "Arun Kumar", department: "CSE", year: "2nd Year", email: "arun@gmail.com" },
  { id: "STU002", name: "Priya", department: "ECE", year: "3rd Year", email: "priya@gmail.com" },
  { id: "STU003", name: "Karthik", department: "IT", year: "1st Year", email: "karthik@gmail.com" },
  { id: "STU004", name: "Divya", department: "CSE", year: "2nd Year", email: "divya@gmail.com" },
  { id: "STU005", name: "Rahul", department: "EEE", year: "4th Year", email: "rahul@gmail.com" }
];

function StudentsPage() {
  return (
    <div style={{
      minHeight: "100vh",
      padding: "35px",
      background: "#f7f4fb",
      fontFamily: "Arial, sans-serif"
    }}>

      <h1 style={{ color: "#35244d" }}>
        Student Management
      </h1>

      <p style={{ color: "#777", marginTop: "10px" }}>
        View and manage registered students.
      </p>

      <div style={{
        background: "white",
        padding: "25px",
        borderRadius: "15px",
        marginTop: "30px",
        overflowX: "auto"
      }}>

        <h2 style={{ color: "#9271bd", marginBottom: "20px" }}>
          Registered Students
        </h2>

        <table style={{
          width: "100%",
          borderCollapse: "collapse",
          textAlign: "left"
        }}>

          <thead>
            <tr>
              {["Student ID", "Name", "Department", "Year", "Email"].map((heading) => (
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
            {students.map((student) => (
              <tr key={student.id}>
                {[student.id, student.name, student.department, student.year, student.email].map((value, index) => (
                  <td key={index} style={{
                    padding: "15px",
                    borderBottom: "1px solid #eee",
                    color: "#352f42"
                  }}>
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>

        </table>
      </div>
    </div>
  );
}

export default StudentsPage;
