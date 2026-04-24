const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function run(cmd) {
    console.log(`Running: ${cmd}`);
    execSync(cmd, { stdio: 'inherit', cwd: __dirname });
}

// Ensure src dirs exist
['src/config', 'src/controllers', 'src/models', 'src/routes', 'src/middlewares'].forEach(dir => {
    fs.mkdirSync(path.join(__dirname, dir), { recursive: true });
});

// Setup Initial files
fs.writeFileSync('package.json', JSON.stringify({
  "name": "notes-app",
  "version": "1.0.0",
  "main": "src/index.js",
  "scripts": {
    "start": "node src/index.js",
    "dev": "nodemon src/index.js"
  },
  "dependencies": {
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "mongoose": "^8.3.2"
  },
  "devDependencies": {
    "nodemon": "^3.1.0"
  }
}, null, 2));

fs.writeFileSync('.env.example', 'MONGO_URI=your_mongodb_connection_string_here\nPORT=5000\n');
fs.writeFileSync('.env', 'PORT=5000\nMONGO_URI=mongodb://localhost:27017/notes-db\n');
fs.writeFileSync('.gitignore', 'node_modules\n.env\n');

fs.writeFileSync('src/config/db.js', `const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);
        console.log(\`MongoDB Connected: \${conn.connection.host}\`);
    } catch (error) {
        console.error(\`Error: \${error.message}\`);
        process.exit(1);
    }
};

module.exports = connectDB;
`);

fs.writeFileSync('src/models/note.model.js', `const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    title:    { type: String, required: [true, "Title is required"] },
    content:  { type: String, required: [true, "Content is required"] },
    category: { type: String, enum: ["work", "personal", "study"], default: "personal" },
    isPinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Note', noteSchema);
`);

fs.writeFileSync('src/app.js', `const express = require('express');
const noteRoutes = require('./routes/note.routes');

const app = express();

app.use(express.json());

app.use('/api/notes', noteRoutes);

module.exports = app;
`);

fs.writeFileSync('src/index.js', `require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(\`Server running on port \${PORT}\`);
    });
});
`);

fs.writeFileSync('src/controllers/note.controller.js', `const Note = require('../models/note.model');\n\n`);

fs.writeFileSync('src/routes/note.routes.js', `const express = require('express');\nconst router = express.Router();\nconst controller = require('../controllers/note.controller');\n\n`);

run('npm install');
run('git init');
run('git add .');
run('git commit -m "chore: initial project setup"');

const endpoints = [
  {
    commit: 'feat: add create bulk notes endpoint (POST /api/notes/bulk)',
    controller: `
exports.createBulkNotes = async (req, res) => {
    try {
        const { notes } = req.body;
        if (!notes || !Array.isArray(notes) || notes.length === 0) {
            return res.status(400).json({ success: false, message: "notes array is required and cannot be empty", data: null });
        }
        const createdNotes = await Note.insertMany(notes);
        res.status(201).json({ success: true, message: \`\${createdNotes.length} notes created successfully\`, data: createdNotes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.post('/bulk', controller.createBulkNotes);\n`
  },
  {
    commit: 'feat: add delete bulk notes endpoint (DELETE /api/notes/bulk)',
    controller: `
exports.deleteBulkNotes = async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ success: false, message: "ids array is required and cannot be empty", data: null });
        }
        const result = await Note.deleteMany({ _id: { $in: ids } });
        res.status(200).json({ success: true, message: \`\${result.deletedCount} notes deleted successfully\`, data: null });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.delete('/bulk', controller.deleteBulkNotes);\n`
  },
  {
    commit: 'feat: add get notes by category endpoint (GET /api/notes/category/:category)',
    controller: `
exports.getNotesByCategory = async (req, res) => {
    try {
        const { category } = req.params;
        const allowed = ["work", "personal", "study"];
        if (!allowed.includes(category)) {
            return res.status(400).json({ success: false, message: "Invalid category. Allowed: work, personal, study", data: null });
        }
        const notes = await Note.find({ category });
        if (notes.length === 0) {
            return res.status(404).json({ success: false, message: \`No notes found for category: \${category}\`, data: null });
        }
        res.status(200).json({ success: true, message: \`Notes fetched for category: \${category}\`, count: notes.length, data: notes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.get('/category/:category', controller.getNotesByCategory);\n`
  },
  {
    commit: 'feat: add get notes by status endpoint (GET /api/notes/status/:isPinned)',
    controller: `
exports.getNotesByStatus = async (req, res) => {
    try {
        const isPinnedParam = req.params.isPinned;
        if (isPinnedParam !== "true" && isPinnedParam !== "false") {
            return res.status(400).json({ success: false, message: "isPinned must be true or false", data: null });
        }
        const isPinned = isPinnedParam === "true";
        const notes = await Note.find({ isPinned });
        const message = isPinned ? "Fetched all pinned notes" : "Fetched all unpinned notes";
        res.status(200).json({ success: true, message, count: notes.length, data: notes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.get('/status/:isPinned', controller.getNotesByStatus);\n`
  },
  {
    commit: 'feat: add filter notes endpoint (GET /api/notes/filter)',
    controller: `
exports.filterNotes = async (req, res) => {
    try {
        const filter = {};
        if (req.query.category) filter.category = req.query.category;
        if (req.query.isPinned !== undefined) filter.isPinned = req.query.isPinned === "true";
        
        const notes = await Note.find(filter);
        res.status(200).json({ success: true, message: "Notes fetched successfully", count: notes.length, data: notes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.get('/filter', controller.filterNotes);\n`
  },
  {
    commit: 'feat: add filter pinned notes endpoint (GET /api/notes/filter/pinned)',
    controller: `
exports.getPinnedNotes = async (req, res) => {
    try {
        const filter = { isPinned: true };
        if (req.query.category) filter.category = req.query.category;
        
        const notes = await Note.find(filter);
        res.status(200).json({ success: true, message: "Pinned notes fetched successfully", count: notes.length, data: notes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.get('/filter/pinned', controller.getPinnedNotes);\n`
  },
  {
    commit: 'feat: add filter notes by category endpoint (GET /api/notes/filter/category)',
    controller: `
exports.filterByCategory = async (req, res) => {
    try {
        const { name } = req.query;
        if (!name) {
            return res.status(400).json({ success: false, message: "Query param 'name' is required", data: null });
        }
        const notes = await Note.find({ category: name });
        res.status(200).json({ success: true, message: \`Notes filtered by category: \${name}\`, count: notes.length, data: notes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.get('/filter/category', controller.filterByCategory);\n`
  },
  {
    commit: 'feat: add filter notes by date range endpoint (GET /api/notes/filter/date-range)',
    controller: `
exports.filterByDateRange = async (req, res) => {
    try {
        const { from, to } = req.query;
        if (!from || !to) {
            return res.status(400).json({ success: false, message: "Both 'from' and 'to' query params are required", data: null });
        }
        const filter = {
            createdAt: {
                $gte: new Date(from),
                $lte: new Date(to)
            }
        };
        const notes = await Note.find(filter);
        res.status(200).json({ success: true, message: \`Notes fetched between \${from} and \${to}\`, count: notes.length, data: notes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.get('/filter/date-range', controller.filterByDateRange);\n`
  },
  {
    commit: 'feat: add paginate notes endpoint (GET /api/notes/paginate)',
    controller: `
exports.paginateNotes = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const total = await Note.countDocuments();
        const totalPages = Math.ceil(total / limit);
        const notes = await Note.find().skip(skip).limit(limit);
        res.status(200).json({
            success: true,
            message: "Notes fetched successfully",
            data: notes,
            pagination: {
                total,
                page,
                limit,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.get('/paginate', controller.paginateNotes);\n`
  },
  {
    commit: 'feat: add paginate notes by category endpoint (GET /api/notes/paginate/category/:category)',
    controller: `
exports.paginateByCategory = async (req, res) => {
    try {
        const filter = { category: req.params.category };
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const total = await Note.countDocuments(filter);
        const totalPages = Math.ceil(total / limit);
        const notes = await Note.find(filter).skip(skip).limit(limit);
        res.status(200).json({
            success: true,
            message: \`Notes fetched for category: \${req.params.category}\`,
            data: notes,
            pagination: {
                total,
                page,
                limit,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.get('/paginate/category/:category', controller.paginateByCategory);\n`
  },
  {
    commit: 'feat: add sort notes endpoint (GET /api/notes/sort)',
    controller: `
exports.sortNotes = async (req, res) => {
    try {
        const allowed = ["title", "createdAt", "updatedAt", "category"];
        const sortBy = req.query.sortBy || "createdAt";
        const order = req.query.order === "asc" ? 1 : -1;

        if (req.query.sortBy && !allowed.includes(sortBy)) {
            return res.status(400).json({ success: false, message: "Invalid sortBy. Allowed: title, createdAt, updatedAt, category", data: null });
        }
        const sortString = order === 1 ? "ascending" : "descending";
        const notes = await Note.find().sort({ [sortBy]: order });
        res.status(200).json({ success: true, message: \`Notes sorted by \${sortBy} in \${sortString} order\`, count: notes.length, data: notes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.get('/sort', controller.sortNotes);\n`
  },
  {
    commit: 'feat: add sort pinned notes endpoint (GET /api/notes/sort/pinned)',
    controller: `
exports.sortPinnedNotes = async (req, res) => {
    try {
        const allowed = ["title", "createdAt", "updatedAt", "category"];
        const sortBy = req.query.sortBy || "createdAt";
        const order = req.query.order === "asc" ? 1 : -1;

        if (req.query.sortBy && !allowed.includes(sortBy)) {
             return res.status(400).json({ success: false, message: "Invalid sortBy. Allowed: title, createdAt, updatedAt, category", data: null });
        }
        const sortString = order === 1 ? "ascending" : "descending";
        const notes = await Note.find({ isPinned: true }).sort({ [sortBy]: order });
        res.status(200).json({ success: true, message: \`Pinned notes sorted by \${sortBy} in \${sortString} order\`, count: notes.length, data: notes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.get('/sort/pinned', controller.sortPinnedNotes);\n`
  },
  {
    commit: 'feat: add create note endpoint (POST /api/notes)',
    controller: `
exports.createNote = async (req, res) => {
    try {
        const { title, content, category, isPinned } = req.body;
        if (!title || !content) {
            return res.status(400).json({ success: false, message: "Title and content are required", data: null });
        }
        const note = await Note.create({ title, content, category, isPinned });
        res.status(201).json({ success: true, message: "Note created successfully", data: note });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.post('/', controller.createNote);\n`
  },
  {
    commit: 'feat: add get all notes endpoint (GET /api/notes)',
    controller: `
exports.getAllNotes = async (req, res) => {
    try {
        const notes = await Note.find();
        res.status(200).json({ success: true, message: "Notes fetched successfully", count: notes.length, data: notes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.get('/', controller.getAllNotes);\n`
  },
  {
    commit: 'feat: add get note summary endpoint (GET /api/notes/:id/summary)',
    controller: `
exports.getNoteSummary = async (req, res) => {
    try {
        if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({ success: false, message: "Invalid note ID", data: null });
        }
        const note = await Note.findById(req.params.id).select("title category isPinned createdAt");
        if (!note) {
            return res.status(404).json({ success: false, message: "Note not found", data: null });
        }
        res.status(200).json({ success: true, message: "Note summary fetched successfully", data: note });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.get('/:id/summary', controller.getNoteSummary);\n`
  },
  {
    commit: 'feat: add get note by id endpoint (GET /api/notes/:id)',
    controller: `
exports.getNoteById = async (req, res) => {
    try {
        if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({ success: false, message: "Invalid note ID", data: null });
        }
        const note = await Note.findById(req.params.id);
        if (!note) {
            return res.status(404).json({ success: false, message: "Note not found", data: null });
        }
        res.status(200).json({ success: true, message: "Note fetched successfully", data: note });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.get('/:id', controller.getNoteById);\n`
  },
  {
    commit: 'feat: add replace note endpoint (PUT /api/notes/:id)',
    controller: `
exports.replaceNote = async (req, res) => {
    try {
        if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({ success: false, message: "Invalid note ID", data: null });
        }
        const { title, content, category, isPinned } = req.body;
        if (!title || !content) {
            return res.status(400).json({ success: false, message: "Title and content are required", data: null });
        }
        const note = await Note.findOneAndReplace(
            { _id: req.params.id },
            { title, content, category, isPinned },
            { new: true, runValidators: true, overwrite: true }
        );
        if (!note) {
            return res.status(404).json({ success: false, message: "Note not found", data: null });
        }
        res.status(200).json({ success: true, message: "Note replaced successfully", data: note });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.put('/:id', controller.replaceNote);\n`
  },
  {
    commit: 'feat: add update note endpoint (PATCH /api/notes/:id)',
    controller: `
exports.updateNote = async (req, res) => {
    try {
        if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({ success: false, message: "Invalid note ID", data: null });
        }
        if (Object.keys(req.body).length === 0) {
            return res.status(400).json({ success: false, message: "No fields provided to update", data: null });
        }
        const note = await Note.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!note) {
            return res.status(404).json({ success: false, message: "Note not found", data: null });
        }
        res.status(200).json({ success: true, message: "Note updated successfully", data: note });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.patch('/:id', controller.updateNote);\n`
  },
  {
    commit: 'feat: add delete note endpoint (DELETE /api/notes/:id)',
    controller: `
exports.deleteNote = async (req, res) => {
    try {
        if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({ success: false, message: "Invalid note ID", data: null });
        }
        const note = await Note.findByIdAndDelete(req.params.id);
        if (!note) {
            return res.status(404).json({ success: false, message: "Note not found", data: null });
        }
        res.status(200).json({ success: true, message: "Note deleted successfully", data: null });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
`,
    route: `router.delete('/:id', controller.deleteNote);\n`
  }
];

for (const ep of endpoints) {
    fs.appendFileSync('src/controllers/note.controller.js', ep.controller);
    fs.appendFileSync('src/routes/note.routes.js', ep.route);
    run('git add .');
    run(`git commit -m "${ep.commit}"`);
}

fs.appendFileSync('src/routes/note.routes.js', `\nmodule.exports = router;\n`);
run('git add .');
run('git commit -m "chore: export router"');

console.log('Project generation and git history successfully created.');
