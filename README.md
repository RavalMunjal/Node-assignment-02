# 📒 Notes Management REST API (Assignment 02)

A complete **REST API for managing notes** built using **Node.js, Express, and MongoDB (Mongoose)**.

This project follows proper **MVC architecture** and includes advanced backend concepts like:
- CRUD Operations
- Route Parameters
- Query Parameters
- Pagination
- Sorting

---

## 🚀 Live API

👉 Base URL:  
https://node-assignment-02.onrender.com/api/notes

---

## 📬 Postman Documentation

👉 View API Collection:  
https://documenter.getpostman.com/view/50840903/2sBXqGpggU

---

## 🛠️ Tech Stack

- Node.js
- Express.js
- MongoDB (Mongoose)
- Postman (API Testing)

---

## 📁 Folder Structure


notes-app/
│
├── src/
│ ├── config/
│ │ └── db.js
│ ├── models/
│ │ └── note.model.js
│ ├── controllers/
│ │ └── note.controller.js
│ ├── routes/
│ │ └── note.routes.js
│ ├── middlewares/
│ ├── app.js
│ └── index.js
│
├── .env
├── .env.example
└── package.json


---

## 📌 Features

### ✅ CRUD Operations
- Create Note
- Create Bulk Notes
- Get All Notes
- Get Note By ID
- Update Note (PUT & PATCH)
- Delete Note
- Delete Bulk Notes

---

### 🔹 Route Parameters
- Get Notes By Category
- Get Notes By Status (Pinned/Unpinned)
- Get Note Summary

---

### 🔹 Query Parameters
- Filter Notes (category, pinned)
- Filter By Category
- Filter By Date Range

---

### 🔹 Pagination
- Paginate All Notes
- Paginate Notes By Category

---

### 🔹 Sorting
- Sort Notes (title, date, category)
- Sort Pinned Notes

---

## 📊 API Endpoints

| Method | Endpoint |
|--------|----------|
| POST   | /api/notes |
| POST   | /api/notes/bulk |
| GET    | /api/notes |
| GET    | /api/notes/:id |
| PUT    | /api/notes/:id |
| PATCH  | /api/notes/:id |
| DELETE | /api/notes/:id |
| DELETE | /api/notes/bulk |

---
