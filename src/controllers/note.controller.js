const Note = require('../models/note.model');


exports.createBulkNotes = async (req, res) => {
    try {
        const { notes } = req.body;
        if (!notes || !Array.isArray(notes) || notes.length === 0) {
            return res.status(400).json({ success: false, message: "notes array is required and cannot be empty", data: null });
        }
        const createdNotes = await Note.insertMany(notes);
        res.status(201).json({ success: true, message: `${createdNotes.length} notes created successfully`, data: createdNotes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};

exports.deleteBulkNotes = async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ success: false, message: "ids array is required and cannot be empty", data: null });
        }
        const result = await Note.deleteMany({ _id: { $in: ids } });
        res.status(200).json({ success: true, message: `${result.deletedCount} notes deleted successfully`, data: null });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message, data: null });
    }
};
