const express = require("express");
const cors = require("cors");
const sql = require("mssql");

const app = express();

app.use(cors());
app.use(express.json());

const dbConfig = {
  server: process.env.DB_SERVER || "sqlserver",
  port: Number(process.env.DB_PORT) || 1433,
  user: process.env.DB_USER || "sa",
  password: process.env.DB_PASSWORD || "YourStrong!Passw0rd2026",
  database: process.env.DB_NAME || "Cobbled",
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

let poolPromise = null;

function getPool() {
  if (!poolPromise) {
    poolPromise = sql.connect(dbConfig);
  }

  return poolPromise;
}

function readJsonResult(result) {
  if (!result || !result.recordset || result.recordset.length === 0) {
    return null;
  }

  const jsonText = result.recordset
    .map(row => {
      const values = Object.values(row);
      return values.length > 0 ? values[0] : "";
    })
    .join("");

  if (!jsonText) {
    return null;
  }

  try {
    return JSON.parse(jsonText);
  } catch (error) {
    return jsonText;
  }
}

app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Cobble API is running"
  });
});

app.get("/api/test-db", async (req, res) => {
  try {
    const pool = await getPool();

    const result = await pool.request().query(`
      SELECT TOP 10 name
      FROM sys.tables
      ORDER BY name;
    `);

    res.json({
      success: true,
      message: "Connected to SQL Server successfully",
      tables: result.recordset
    });
  } catch (error) {
    console.error("Database test failed:", error);

    poolPromise = null;

    res.status(500).json({
      success: false,
      message: "Failed to connect to SQL Server",
      error: error.message
    });
  }
});

app.get("/api/project-contacts", async (req, res) => {
  try {
    const pool = await getPool();

    const payload = {
      TenantID: req.query.TenantID || null,
      OrgID: req.query.OrgID || null,
      ProjectID: req.query.ProjectID || null,
      ProjectContactID: req.query.ProjectContactID || null
    };

    const result = await pool.request()
      .input("Action", sql.NVarChar(10), "SELECT")
      .input("Payload", sql.NVarChar(sql.MAX), JSON.stringify(payload))
      .execute("[prb].[prb_ProjectContacts_CRUD_JSON]");

    const data = readJsonResult(result);

    res.json({
      success: true,
      message: "Project contacts loaded successfully",
      data: data
    });
  } catch (error) {
    console.error("SELECT failed:", error);

    poolPromise = null;

    res.status(500).json({
      success: false,
      message: "Failed to load project contacts",
      error: error.message
    });
  }
});

app.post("/api/project-contacts", async (req, res) => {
  try {
    const pool = await getPool();

    const payload = {
      TenantID: req.body.TenantID,
      OrgID: req.body.OrgID,
      ProjectID: req.body.ProjectID,
      ContactMemberID: req.body.ContactMemberID,
      ContactRole: req.body.ContactRole,
      ContactNameSnapshot: req.body.ContactNameSnapshot,
      PhoneSnapshot: req.body.PhoneSnapshot,
      EmailSnapshot: req.body.EmailSnapshot,
      IsPrimary: req.body.IsPrimary,
      ContactNotes: req.body.ContactNotes
    };

    const result = await pool.request()
      .input("Action", sql.NVarChar(10), "INSERT")
      .input("Payload", sql.NVarChar(sql.MAX), JSON.stringify(payload))
      .execute("[prb].[prb_ProjectContacts_CRUD_JSON]");

    const data = readJsonResult(result);

    res.json({
      success: true,
      message: "Project contact inserted successfully",
      data: data
    });
  } catch (error) {
    console.error("INSERT failed:", error);

    poolPromise = null;

    res.status(500).json({
      success: false,
      message: "Failed to insert project contact",
      error: error.message
    });
  }
});

app.put("/api/project-contacts/:id", async (req, res) => {
  try {
    const pool = await getPool();

    const payload = {
      TenantID: req.body.TenantID,
      OrgID: req.body.OrgID,
      ProjectID: req.body.ProjectID,
      ProjectContactID: req.params.id,
      ContactMemberID: req.body.ContactMemberID,
      ContactRole: req.body.ContactRole,
      ContactNameSnapshot: req.body.ContactNameSnapshot,
      PhoneSnapshot: req.body.PhoneSnapshot,
      EmailSnapshot: req.body.EmailSnapshot,
      IsPrimary: req.body.IsPrimary,
      ContactNotes: req.body.ContactNotes
    };

    const result = await pool.request()
      .input("Action", sql.NVarChar(10), "UPDATE")
      .input("Payload", sql.NVarChar(sql.MAX), JSON.stringify(payload))
      .execute("[prb].[prb_ProjectContacts_CRUD_JSON]");

    const data = readJsonResult(result);

    res.json({
      success: true,
      message: "Project contact updated successfully",
      data: data
    });
  } catch (error) {
    console.error("UPDATE failed:", error);

    poolPromise = null;

    res.status(500).json({
      success: false,
      message: "Failed to update project contact",
      error: error.message
    });
  }
});

app.delete("/api/project-contacts/:id", async (req, res) => {
  try {
    const pool = await getPool();

    const payload = {
      TenantID: req.body.TenantID,
      OrgID: req.body.OrgID,
      ProjectID: req.body.ProjectID,
      ProjectContactID: req.params.id
    };

    const result = await pool.request()
      .input("Action", sql.NVarChar(10), "DELETE")
      .input("Payload", sql.NVarChar(sql.MAX), JSON.stringify(payload))
      .execute("[prb].[prb_ProjectContacts_CRUD_JSON]");

    const data = readJsonResult(result);

    res.json({
      success: true,
      message: "Project contact deleted successfully",
      data: data
    });
  } catch (error) {
    console.error("DELETE failed:", error);

    poolPromise = null;

    res.status(500).json({
      success: false,
      message: "Failed to delete project contact",
      error: error.message
    });
  }
});

app.listen(3000, () => {
  console.log("Cobble API is running on port 3000");
});