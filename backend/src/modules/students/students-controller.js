const asyncHandler = require("express-async-handler");
const { getAllStudents, addNewStudent, getStudentDetail, setStudentStatus } = require("./students-service");
const { findStudentToUpdate } = require("./students-repository");
const { ApiError, processDBRequest } = require("../../utils");

const toIntOrNull = (val) => {
    if (val === undefined || val === null) 
        return null;
    if (typeof val === "number" && Number.isInteger(val)) 
        return val;
    if (typeof val === "string") {
        const n = Number.parseInt(val, 10);
        return Number.isNaN(n) ? null : n;
    }
    return null;
};

const isValidEmail = (email) => {
    if (typeof email !== "string") 
        return false;
    return /.+@.+\..+/.test(email);
};

const classExists = async (name) => {
    if (!name) 
        return false;
    const query = "SELECT 1 FROM classes WHERE name = $1 LIMIT 1";
    const { rowCount } = await processDBRequest({ query, queryParams: [name] });
    return rowCount > 0;
};

const sectionExists = async (name) => {
    if (!name) return false;
    const query = "SELECT 1 FROM sections WHERE name = $1 LIMIT 1";
    const { rowCount } = await processDBRequest({ query, queryParams: [name] });
    return rowCount > 0;
};

const handleGetAllStudents = asyncHandler(async (req, res) => {
    const { name, class: classParam, section, roll } = req.query;
    const parsedRoll = toIntOrNull(roll);
    const students = await getAllStudents({ name, className: classParam, section, roll: parsedRoll });
    res.json({ students });
});

const handleAddStudent = asyncHandler(async (req, res) => {
    const payload = req.body;
    const { name, email } = payload;
    if (!name || !isValidEmail(email)) {
        throw new ApiError(400, "Invalid payload: name or email");
    }
    let normalized = { ...payload, roll: toIntOrNull(payload.roll) };
    if (normalized.class && !(await classExists(normalized.class))) {
        normalized.class = null;
    }
    if (normalized.section && !(await sectionExists(normalized.section))) {
        normalized.section = null;
    }
    const message = await addNewStudent(normalized);
    res.json(message);
});

const handleUpdateStudent = asyncHandler(async (req, res) => {
    const { id: userId } = req.params;
    const payload = req.body;
    const id = Number(userId);
    if (!Number.isInteger(id))
        throw new ApiError(400, "Invalid user id");

    let normalized = { ...payload, id, roll: toIntOrNull(payload.roll) };
    if (normalized.class && !(await classExists(normalized.class)))
        normalized.class = null;
    if (normalized.section && !(await sectionExists(normalized.section)))
        normalized.section = null;

    await findStudentToUpdate(normalized);
    res.json({ message: "Student updated successfully" });
});

const handleGetStudentDetail = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const student = await getStudentDetail(id);
    res.json(student);
});

const handleStudentStatus = asyncHandler(async (req, res) => {
    const { id: userId } = req.params;
    const { id: reviewerId } = req.user;
    const { status } = req.body;
    const message = await setStudentStatus({ userId, reviewerId, status });
    res.json(message);
});

module.exports = {
    handleGetAllStudents,
    handleGetStudentDetail,
    handleAddStudent,
    handleStudentStatus,
    handleUpdateStudent,
};
