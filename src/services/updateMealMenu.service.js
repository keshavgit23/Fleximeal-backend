const pool = require("../config/db");

const MAX_MENU_ITEMS = 50;
const MAX_ITEM_NAME_LENGTH = 100;

const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const updateMealMenu = async ({ clerkId, mealId, menuItems }) => {
  const mealIdText = String(mealId ?? "");
  const parsedMealId = Number(mealIdText);

  if (
    !/^\d+$/.test(mealIdText) ||
    !Number.isSafeInteger(parsedMealId) ||
    parsedMealId < 1
  ) {
    throw createError(400, "Invalid meal ID");
  }

  if (!Array.isArray(menuItems)) {
    throw createError(400, "Menu items must be an array");
  }

  if (menuItems.length > MAX_MENU_ITEMS) {
    throw createError(
      400,
      `Menu cannot contain more than ${MAX_MENU_ITEMS} items`
    );
  }

  const cleanedMenuItems = [];
  const seenItems = new Set();

  for (const item of menuItems) {
    if (typeof item !== "string") {
      throw createError(400, "Menu item names must be strings");
    }

    const cleanedItem = item.trim();

    if (!cleanedItem) {
      throw createError(400, "Menu item names cannot be empty");
    }

    if (Array.from(cleanedItem).length > MAX_ITEM_NAME_LENGTH) {
      throw createError(
        400,
        `Menu item names cannot exceed ${MAX_ITEM_NAME_LENGTH} characters`
      );
    }

    const normalizedItem = cleanedItem.toLowerCase();
    if (seenItems.has(normalizedItem)) {
      throw createError(400, "Duplicate menu items are not allowed");
    }

    seenItems.add(normalizedItem);
    cleanedMenuItems.push(cleanedItem);
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const mealResult = await client.query(
      `
      SELECT
        m.meal_id,
        m.status,
        COALESCE(
          u.clerk_id = $2 AND u.user_role = 'mess_owner',
          FALSE
        ) AS is_owner
      FROM meals m
      LEFT JOIN mess_profiles mp
        ON mp.profile_id = m.profile_id
      LEFT JOIN users u
        ON u.user_id = mp.user_id
      WHERE m.meal_id = $1
      FOR UPDATE OF m
      `,
      [parsedMealId, clerkId]
    );

    if (mealResult.rowCount === 0) {
      throw createError(404, "Meal not found");
    }

    const meal = mealResult.rows[0];
    if (!meal.is_owner) {
      throw createError(403, "Meal does not belong to this mess owner");
    }

    if (!["UPCOMING", "ACTIVE"].includes(meal.status)) {
      throw createError(409, "This meal can no longer be edited");
    }

    const existingItemsResult = await client.query(
      `
      SELECT item_name
      FROM meal_menu_items
      WHERE meal_id = $1
      ORDER BY menu_item_id
      `,
      [parsedMealId]
    );
    const existingItems = existingItemsResult.rows.map(
      (row) => row.item_name
    );

    const menuIsUnchanged =
      existingItems.length === cleanedMenuItems.length &&
      existingItems.every(
        (item, index) => item === cleanedMenuItems[index]
      );

    if (!menuIsUnchanged) {
      await client.query(
        "DELETE FROM meal_menu_items WHERE meal_id = $1",
        [parsedMealId]
      );

      for (const itemName of cleanedMenuItems) {
        await client.query(
          `
          INSERT INTO meal_menu_items (meal_id, item_name)
          VALUES ($1, $2)
          `,
          [parsedMealId, itemName]
        );
      }
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return {
      mealId: meal.meal_id,
      menuItems: cleanedMenuItems,
    };
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  updateMealMenu,
};
