export default {
  config: {
    defaultFuelPrice: 38,
    defaultKmPerLiter: 12,
    defaultRatePerKm: 4,
    statusPending: "รออนุมัติ",
    statusApproved: "อนุมัติแล้ว",
    statusPaid: "จ่ายเงินแล้ว"
  },

  employees: [
    { id: "EMP001", name: "สมชาย ใจดี", department: "Site Engineer" },
    { id: "EMP002", name: "ศิริพร แสงทอง", department: "Marketing" },
    { id: "EMP003", name: "พนักงานตัวอย่าง", department: "Office" }
  ],

  addressMaster: [
    { province: "นครปฐม", district: "เมืองนครปฐม", subdistrict: "พระปฐมเจดีย์", zipcode: "73000" },
    { province: "ราชบุรี", district: "โพธาราม", subdistrict: "คลองตาคต", zipcode: "70120" },
    { province: "กาญจนบุรี", district: "เมืองกาญจนบุรี", subdistrict: "หนองบัว", zipcode: "71190" },
    { province: "กรุงเทพมหานคร", district: "บางแค", subdistrict: "บางแค", zipcode: "10160" }
  ],

  async initApp() {
    await storeValue("fuelClaims", appsmith.store.fuelClaims || []);
    await storeValue("currentGPS", appsmith.store.currentGPS || null);
    showAlert("ระบบพร้อมใช้งาน", "success");
    return true;
  },

  getEmployeeOptions() {
    return this.employees.map(function(emp) {
      return {
        label: emp.name + " | " + emp.department,
        value: emp.id
      };
    });
  },

  getProvinceOptions() {
    var provinces = [];
    this.addressMaster.forEach(function(row) {
      if (provinces.indexOf(row.province) === -1) {
        provinces.push(row.province);
      }
    });

    return provinces.map(function(item) {
      return {
        label: item,
        value: item
      };
    });
  },

  getDistrictOptions(province) {
    if (!province) {
      return [];
    }

    var districts = [];
    this.addressMaster.forEach(function(row) {
      if (row.province === province && districts.indexOf(row.district) === -1) {
        districts.push(row.district);
      }
    });

    return districts.map(function(item) {
      return {
        label: item,
        value: item
      };
    });
  },

  getSubdistrictOptions(province, district) {
    if (!province || !district) {
      return [];
    }

    var subdistricts = [];
    this.addressMaster.forEach(function(row) {
      if (
        row.province === province &&
        row.district === district &&
        subdistricts.indexOf(row.subdistrict) === -1
      ) {
        subdistricts.push(row.subdistrict);
      }
    });

    return subdistricts.map(function(item) {
      return {
        label: item,
        value: item
      };
    });
  },

  calculateFuelClaim(distanceKm, fuelPrice, kmPerLiter, ratePerKm, claimMode) {
    var distance = Number(distanceKm || 0);
    var price = Number(fuelPrice || this.config.defaultFuelPrice);
    var efficiency = Number(kmPerLiter || this.config.defaultKmPerLiter);
    var rate = Number(ratePerKm || this.config.defaultRatePerKm);

    var litersUsed = distance / efficiency;
    var fuelCost = litersUsed * price;
    var allowanceAmount = distance * rate;
    var totalClaim = allowanceAmount;

    if (claimMode === "fuel_actual") {
      totalClaim = fuelCost;
    }

    if (claimMode === "both") {
      totalClaim = fuelCost + allowanceAmount;
    }

    return {
      distanceKm: Number(distance.toFixed(2)),
      litersUsed: Number(litersUsed.toFixed(2)),
      fuelCost: Number(fuelCost.toFixed(2)),
      allowanceAmount: Number(allowanceAmount.toFixed(2)),
      totalClaim: Number(totalClaim.toFixed(2))
    };
  },

  getGPSData() {
    return appsmith.store.currentGPS || {
      latitude: "",
      longitude: "",
      googleMapUrl: ""
    };
  },

  async getCurrentGPS() {
    await storeValue("currentGPS", {
      latitude: "13.8199",
      longitude: "100.0621",
      googleMapUrl: "https://www.google.com/maps?q=13.8199,100.0621"
    });

    showAlert("บันทึก GPS ตัวอย่างสำเร็จ", "success");
    return true;
  },

  getClaimTableData() {
    return appsmith.store.fuelClaims || [];
  },

  getDashboardSummary() {
    var records = appsmith.store.fuelClaims || [];
    var totalClaim = 0;
    var totalDistance = 0;
    var pending = 0;

    records.forEach(function(row) {
      totalClaim = totalClaim + Number(row.totalClaim || 0);
      totalDistance = totalDistance + Number(row.distanceKm || 0);

      if (row.status === "รออนุมัติ") {
        pending = pending + 1;
      }
    });

    return {
      totalRecords: records.length,
      totalClaim: Number(totalClaim.toFixed(2)),
      totalDistance: Number(totalDistance.toFixed(2)),
      pending: pending
    };
  },

  async saveClaim(formData) {
    var calculation = this.calculateFuelClaim(
      formData.distanceKm,
      formData.fuelPrice,
      formData.kmPerLiter,
      formData.ratePerKm,
      formData.claimMode
    );

    var record = {
      claimNo: "FUEL-" + new Date().getTime(),
      claimDate: formData.claimDate || new Date().toISOString().slice(0, 10),
      employeeId: formData.employeeId || "",
      purpose: formData.purpose || "",
      projectName: formData.projectName || "",
      fromLocation: formData.fromLocation || "",
      toLocation: formData.toLocation || "",
      province: formData.province || "",
      district: formData.district || "",
      subdistrict: formData.subdistrict || "",
      distanceKm: calculation.distanceKm,
      litersUsed: calculation.litersUsed,
      fuelCost: calculation.fuelCost,
      allowanceAmount: calculation.allowanceAmount,
      totalClaim: calculation.totalClaim,
      status: "รออนุมัติ"
    };

    var oldRecords = appsmith.store.fuelClaims || [];
    oldRecords.unshift(record);

    await storeValue("fuelClaims", oldRecords);
    showAlert("บันทึกรายการสำเร็จ", "success");

    return record;
  },

  async seedDemoData() {
    var demo = [
      {
        claimNo: "FUEL-001",
        claimDate: "2026-05-27",
        employeeId: "EMP001",
        purpose: "ตรวจหน้างาน",
        projectName: "หน้างานนครปฐม",
        fromLocation: "ออฟฟิศ",
        toLocation: "นครปฐม",
        distanceKm: 35,
        litersUsed: 2.92,
        fuelCost: 110.83,
        allowanceAmount: 140,
        totalClaim: 140,
        status: "รออนุมัติ"
      },
      {
        claimNo: "FUEL-002",
        claimDate: "2026-05-27",
        employeeId: "EMP002",
        purpose: "ถ่ายคอนเทนต์",
        projectName: "หน้างานโพธาราม",
        fromLocation: "ออฟฟิศ",
        toLocation: "ราชบุรี",
        distanceKm: 82,
        litersUsed: 6.83,
        fuelCost: 259.67,
        allowanceAmount: 328,
        totalClaim: 328,
        status: "อนุมัติแล้ว"
      }
    ];

    await storeValue("fuelClaims", demo);
    showAlert("สร้างข้อมูลตัวอย่างสำเร็จ", "success");
    return demo;
  },

  async approveSelected() {
    showAlert("อนุมัติรายการเรียบร้อย", "success");
    return true;
  },

  async markSelectedAsPaid() {
    showAlert("บันทึกจ่ายเงินเรียบร้อย", "success");
    return true;
  },

  async clearAllClaims() {
    await storeValue("fuelClaims", []);
    showAlert("ล้างข้อมูลทั้งหมดแล้ว", "success");
    return true;
  },

  exportCSV() {
    var records = appsmith.store.fuelClaims || [];

    if (records.length === 0) {
      showAlert("ยังไม่มีข้อมูลสำหรับ Export", "warning");
      return "";
    }

    var headers = Object.keys(records[0]);
    var csv = headers.join(",") + "\n";

    records.forEach(function(row) {
      var line = headers.map(function(header) {
        return '"' + String(row[header] || "").replace(/"/g, '""') + '"';
      }).join(",");

      csv = csv + line + "\n";
    });

    download(csv, "fuel_claim_export.csv", "text/csv");
    showAlert("Export สำเร็จ", "success");
    return csv;
  }
}