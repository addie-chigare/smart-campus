const express = require("express");
const { register, login, getMe, getUsers, updateAssignments, deleteUser } = require("../controllers/authController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);

// Principal management endpoints
router.get("/users", protect, authorize("Principal"), getUsers);
router.put("/users/:id/assignments", protect, authorize("Principal"), updateAssignments);
router.delete("/users/:id", protect, authorize("Principal"), deleteUser);

module.exports = router;
