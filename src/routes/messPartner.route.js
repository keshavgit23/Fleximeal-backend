const express = require("express");

const authenticate = require("../middleware/auth.middleware");

const {
  getMessPartnerController,
} = require("../controllers/getMessPartnerSetup.controller");

const {
  updateMonthlyPriceController,
} = require("../controllers/updateMonthlyPrice.controller");

const {
  updateMessProfileController,
} = require("../controllers/updateMessProfile.controller");

const {
  publishMessController,
} = require("../controllers/publishMess.controller");

const uploadMessPhoto = require("../middleware/messPhotoUpload.middleware");
const {
  updateMessPhotoController,
} = require("../controllers/updateMessPhoto.controller");

const {
  createMessPlanController,
} = require("../controllers/createMessPlan.controller");
const {
  getMessPlansController,
} = require("../controllers/getMessPlans.controller");
const {
  createUpiSettingsController,
} = require("../controllers/createUpiSettings.controller");

const {
  getUpiSettingsController,
} = require("../controllers/getUpiSettings.controller");
const {
  updateMealMenuController,
} = require("../controllers/updateMealMenu.controller");
const router = express.Router();

router.put(
  "/meals/:mealId/menu",
  authenticate,
  updateMealMenuController
);

router.get(
  "/setup",
  authenticate,
  getMessPartnerController
);

router.patch("/setup/price", authenticate, updateMonthlyPriceController);

router.patch("/setup/profile", authenticate, updateMessProfileController);

router.patch(
  "/setup/photo",
  authenticate,
  uploadMessPhoto.single("photo"),
  updateMessPhotoController
);

router.patch("/publish", authenticate, publishMessController);
router.post(
  "/plans",
  authenticate,
  createMessPlanController
);
router.get("/plans", authenticate, getMessPlansController);

// UPI Payment Settings
router.post(
  "/payment-settings",
  authenticate,
  createUpiSettingsController
);

router.get(
  "/payment-settings",
  authenticate,
  getUpiSettingsController
);

module.exports = router;