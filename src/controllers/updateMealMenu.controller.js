const {
  updateMealMenu,
} = require("../services/updateMealMenu.service");

const updateMealMenuController = async (req, res) => {
  try {
    const result = await updateMealMenu({
      clerkId: req.auth.sub,
      mealId: req.params.mealId,
      menuItems: req.body?.menuItems,
    });

    return res.status(200).json({
      success: true,
      message: "Menu updated successfully",
      data: result,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Failed to update meal menu:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to update meal menu",
    });
  }
};

module.exports = {
  updateMealMenuController,
};
