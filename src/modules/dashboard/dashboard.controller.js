import * as dashboardService from "./dashboard.service.js";
import { success } from "../../lib/response.js";

export const getDashboard = async (req, res, next) => {
  try {
    const data = await dashboardService.getDashboardData(req.user.branchId);
    return success(res, data, "Dashboard berhasil diambil");
  } catch (err) {
    next(err);
  }
};
