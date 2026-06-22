// Google Apps Script Backend for EasyQR
// Save this file as Code.gs in your Google Apps Script project

var MAIN_FOLDER_NAME = "EasyQR";
var SHEET_NAME_TEMPLATES = "Templates";
var SHEET_NAME_SETTINGS = "Settings";

function setupEasyQR() {
  // 1. Create Google Drive Folder naming EasyQR
  var folders = DriveApp.getFoldersByName(MAIN_FOLDER_NAME);
  var mainFolder;
  if (folders.hasNext()) {
    mainFolder = folders.next();
  } else {
    mainFolder = DriveApp.createFolder(MAIN_FOLDER_NAME);
  }
  
  // 2. Create Subfolders: Templates, Thumbnails, Backups
  var subfolders = ["Templates", "Thumbnails", "Backups"];
  var folderIds = {};
  for (var i = 0; i < subfolders.length; i++) {
    var sf = mainFolder.getFoldersByName(subfolders[i]);
    if (sf.hasNext()) {
      folderIds[subfolders[i]] = sf.next().getId();
    } else {
      folderIds[subfolders[i]] = mainFolder.createFolder(subfolders[i]).getId();
    }
  }

  // 3. Create Google Sheet naming EasyQR_DB
  var files = mainFolder.getFilesByName("EasyQR_DB");
  var ss = null;
  if (files.hasNext()) {
    try {
      ss = SpreadsheetApp.openById(files.next().getId());
    } catch(e) {
      // file might be broken or not a spreadsheet
    }
  }
  
  if (!ss) {
    ss = SpreadsheetApp.create("EasyQR_DB");
    try {
      DriveApp.getFileById(ss.getId()).moveTo(mainFolder);
    } catch(e) {
      // fallback for older Drive APIs or shared drives where moveTo behaves differently
      var file = DriveApp.getFileById(ss.getId());
      mainFolder.addFile(file);
      DriveApp.getRootFolder().removeFile(file);
    }
  }

  // 4. Create Tabs: Templates and Settings
  var tSheet = ss.getSheetByName(SHEET_NAME_TEMPLATES);
  if (!tSheet) {
    tSheet = ss.insertSheet(SHEET_NAME_TEMPLATES);
    tSheet.appendRow(["id", "name", "fileId", "fileUrl", "thumbnailUrl", "qrX", "qrY", "qrWidth", "qrHeight", "outputWidth", "outputHeight", "status", "createdAt", "updatedAt"]);
    
    // Delete default Sheet1
    var s1 = ss.getSheetByName("Sheet1");
    if(s1) ss.deleteSheet(s1);
  }

  var sSheet = ss.getSheetByName(SHEET_NAME_SETTINGS);
  if (!sSheet) {
    sSheet = ss.insertSheet(SHEET_NAME_SETTINGS);
    sSheet.appendRow(["key", "value"]);
    // Insert default settings
    sSheet.appendRow(["pin", "1234"]);
  }

  var dSheet = ss.getSheetByName("DynamicQRs");
  if (!dSheet) {
    dSheet = ss.insertSheet("DynamicQRs");
    dSheet.appendRow(["id", "shortCode", "targetUrl", "title", "createdAt", "status"]);
  }

  var aSheet = ss.getSheetByName("Analytics");
  if (!aSheet) {
    aSheet = ss.insertSheet("Analytics");
    aSheet.appendRow(["id", "shortCode", "timestamp", "userAgent"]);
  }

  // 5. Save Folder IDs and Sheet ID to Script Properties
  PropertiesService.getScriptProperties().setProperty("MAIN_FOLDER_ID", mainFolder.getId());
  PropertiesService.getScriptProperties().setProperty("DB_SHEET_ID", ss.getId());
  PropertiesService.getScriptProperties().setProperty("TEMPLATES_FOLDER_ID", folderIds["Templates"]);
  PropertiesService.getScriptProperties().setProperty("THUMBNAILS_FOLDER_ID", folderIds["Thumbnails"]);
  PropertiesService.getScriptProperties().setProperty("BACKUPS_FOLDER_ID", folderIds["Backups"]);

  return "Setup completed! DB ID: " + ss.getId();
}

function doOptions(e) {
  var headers = {
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400"
  };
  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.JSON)
    .setHeaders(headers);
}

function doGet(e) {
  var action = e.parameter.action;
  
  if (e.parameter.q) {
    return handleDynamicRedirect(e.parameter.q, e);
  }

  var response = { status: 'success' };
  
  try {
    if (action === "listTemplates") {
      response.data = listTemplates();
    } else if (action === "getSettings") {
      response.data = getSettings();
    } else if (action === "getDriveFile") {
      var fileId = e.parameter.fileId;
      var file = DriveApp.getFileById(fileId);
      var blob = file.getBlob();
      var base64 = Utilities.base64Encode(blob.getBytes());
      var mimeType = blob.getContentType();
      response.data = { base64: base64, mimeType: mimeType };
    } else if (action === "setup") {
      response.data = setupEasyQR();
    } else {
      response.message = "EasyQR API is running. Action not specified or invalid. Usage: ?action=listTemplates";
    }
  } catch (error) {
    response.status = 'error';
    response.message = error.toString();
  }

  return ContentService.createTextOutput(JSON.stringify(response))
                       .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var response = { status: 'success' };
  
  try {
    var rawData = e.postData.contents;
    var data = JSON.parse(rawData);
    var action = data.action;
    var payload = data.payload;

    if (action === "uploadTemplate") {
      // payload: { base64, fileName, mimeType, metadata }
      response.data = uploadTemplate(payload.base64, payload.fileName, payload.mimeType, payload.metadata);
    } else if (action === "getDriveFile") {
      var fileId = payload.fileId;
      var file = DriveApp.getFileById(fileId);
      var blob = file.getBlob();
      var base64 = Utilities.base64Encode(blob.getBytes());
      var mimeType = blob.getContentType();
      response.data = { base64: base64, mimeType: mimeType };
    } else if (action === "updateTemplate") {
      // payload: { id, data }
      response.data = updateTemplate(payload.id, payload.data);
    } else if (action === "deleteTemplate") {
      // payload: { id }
      response.data = deleteTemplate(payload.id);
    } else if (action === "toggleTemplateStatus") {
      // payload: { id, status }
      response.data = toggleTemplateStatus(payload.id, payload.status);
    } else if (action === "updateSettings") {
      response.data = updateSettings(payload);
    } else if (action === "checkAdminPin") {
      response.data = checkAdminPin(payload.pin);
    } else if (action === "saveTemplate") {
       // Legacy support for older frontend codebase
       response.data = handleSaveTemplate(payload); 
    } else if (action === "createDynamicQR") {
       response.data = createDynamicQR(payload);
    } else if (action === "listDynamicQRs") {
       response.data = listDynamicQRs();
    } else if (action === "deleteDynamicQR") {
       response.data = deleteDynamicQR(payload.id);
    } else if (action === "getAnalytics") {
       response.data = getAnalytics();
    } else {
      throw new Error("Unknown action: " + action);
    }
  } catch (error) {
    response.status = 'error';
    response.message = error.toString();
  }

  return ContentService.createTextOutput(JSON.stringify(response))
                       .setMimeType(ContentService.MimeType.JSON);
}

function uploadTemplate(base64, fileName, mimeType, metadata) {
  var folderId = PropertiesService.getScriptProperties().getProperty("TEMPLATES_FOLDER_ID");
  var folder = DriveApp.getFolderById(folderId);
  
  var blob = Utilities.newBlob(Utilities.base64Decode(base64), mimeType, fileName);
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  
  var fileId = file.getId();
  var fileUrl = "https://drive.google.com/uc?id=" + fileId;
  
  // Save to Sheet
  var ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName(SHEET_NAME_TEMPLATES);
  
  var now = new Date().toISOString();
  var newId = metadata.id || Utilities.getUuid();
  
  sheet.appendRow([
    newId,
    metadata.name || fileName,
    fileId,
    fileUrl,
    "", // thumbnailUrl
    metadata.qrX || 0,
    metadata.qrY || 0,
    metadata.qrWidth || 0,
    metadata.qrHeight || 0,
    metadata.outputWidth || 0,
    metadata.outputHeight || 0,
    "active", // status
    now,
    now
  ]);
  
  return { id: newId, url: fileUrl };
}

function listTemplates() {
  var ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
  if(!ssId) throw new Error("API not setup. Please run setup first.");
  
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName(SHEET_NAME_TEMPLATES);
  var data = sheet.getDataRange().getValues();
  
  var templates = [];
  var headers = data[0];
  
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if(row[11] === "deleted") continue; // skip deleted status
    
    var t = {};
    for(var j=0; j<headers.length; j++) {
      t[headers[j]] = row[j];
    }
    
    templates.push({
      id: t.id,
      name: t.name,
      fileId: t.fileId,
      fileUrl: t.fileUrl,
      thumbnailUrl: t.thumbnailUrl,
      qrX: t.qrX,
      qrY: t.qrY,
      qrWidth: t.qrWidth,
      qrHeight: t.qrHeight,
      outputWidth: t.outputWidth,
      outputHeight: t.outputHeight,
      status: t.status,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
      // Frontend legacy mappings
      imageSrc: t.fileUrl,
      width: t.outputWidth,
      height: t.outputHeight,
      qrSize: t.qrWidth 
    });
  }
  return templates;
}

function updateTemplate(id, dataToUpdate) {
  var ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName(SHEET_NAME_TEMPLATES);
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
       for (var key in dataToUpdate) {
         var colIndex = headers.indexOf(key);
         if (colIndex > -1) {
           sheet.getRange(i+1, colIndex+1).setValue(dataToUpdate[key]);
         }
       }
       // Update updatedAt
       var updatedColIndex = headers.indexOf("updatedAt");
       if (updatedColIndex > -1) {
         sheet.getRange(i+1, updatedColIndex+1).setValue(new Date().toISOString());
       }
       return { success: true };
    }
  }
  throw new Error("Template not found");
}

function deleteTemplate(id) {
  var ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
  if (!ssId) throw new Error("API not setup. Please run setup first.");
  
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName(SHEET_NAME_TEMPLATES);
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var idColIndex = headers.indexOf("id");
  var fileIdColIndex = headers.indexOf("fileId");
  var nameColIndex = headers.indexOf("name");
  
  var response = { success: true, message: "Template deleted successfully" };
  var found = false;
  
  var searchId = String(id).trim();
  var debugInfo = { receivedId: searchId, foundBy: null, availableIds: [], availableFileIds: [], availableNames: [] };
  
  for (var i = 1; i < data.length; i++) {
    var rowId = idColIndex > -1 ? String(data[i][idColIndex]).trim() : "";
    var rowFileId = fileIdColIndex > -1 ? String(data[i][fileIdColIndex]).trim() : "";
    var rowName = nameColIndex > -1 ? String(data[i][nameColIndex]).trim() : "";
    
    if (debugInfo.availableIds.length < 5) {
       if (rowId) debugInfo.availableIds.push(rowId);
       if (rowFileId) debugInfo.availableFileIds.push(rowFileId);
       if (rowName) debugInfo.availableNames.push(rowName);
    }
    
    if (rowId === searchId || (rowFileId && rowFileId === searchId) || (rowName && rowName === searchId)) {
      found = true;
      if (rowId === searchId) debugInfo.foundBy = "id";
      else if (rowFileId === searchId) debugInfo.foundBy = "fileId";
      else debugInfo.foundBy = "name";
      
      response.debugInfo = debugInfo;

      if (rowFileId) {
        try {
          DriveApp.getFileById(rowFileId).setTrashed(true);
        } catch(e) {
          response.warning = "Sheet row deleted, but Drive file not found or could not be trashed.";
        }
      }
      
      try {
        sheet.deleteRow(i + 1);
      } catch(e) {
        throw new Error("Drive file trashed, but failed to delete Sheet row: " + e.message);
      }
      
      break;
    }
  }
  
  if (!found) {
    throw new Error("Template not found in Sheet. Debug: " + JSON.stringify(debugInfo));
  }
  
  return response;
}

function toggleTemplateStatus(id, status) {
  var ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName(SHEET_NAME_TEMPLATES);
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  
  var statusColIndex = headers.indexOf("status");
  var updatedAtColIndex = headers.indexOf("updatedAt");
  
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
       if (statusColIndex > -1) sheet.getRange(i+1, statusColIndex+1).setValue(status);
       if (updatedAtColIndex > -1) sheet.getRange(i+1, updatedAtColIndex+1).setValue(new Date().toISOString());
       return { success: true, status: status };
    }
  }
  throw new Error("Template not found");
}

function getSettings() {
  var ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
  
  try {
    if (!ssId) throw new Error("Not setup");
    var ss = SpreadsheetApp.openById(ssId);
    var sheet = ss.getSheetByName(SHEET_NAME_SETTINGS);
    var data = sheet.getDataRange().getValues();
    
    var settings = {};
    for (var i = 1; i < data.length; i++) {
      if(data[i][0]) {
        settings[data[i][0]] = data[i][1];
      }
    }
    return settings;
  } catch(e) {
    try {
      setupEasyQR();
      ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
      var ss2 = SpreadsheetApp.openById(ssId);
      var sheet2 = ss2.getSheetByName(SHEET_NAME_SETTINGS);
      var data2 = sheet2.getDataRange().getValues();
      var settings = {};
      for (var i = 1; i < data2.length; i++) {
        if(data2[i][0]) settings[data2[i][0]] = data2[i][1];
      }
      return settings;
    } catch(e2) {
      return {};
    }
  }
}

function updateSettings(settingsData) {
  var ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName(SHEET_NAME_SETTINGS);
  var data = sheet.getDataRange().getValues(); // old data
  
  for (var key in settingsData) {
    if(!key) continue;
    var found = false;
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] === key) {
         sheet.getRange(i+1, 2).setValue(typeof settingsData[key] === 'object' ? JSON.stringify(settingsData[key]) : settingsData[key]);
         found = true;
         break;
      }
    }
    if (!found) {
      sheet.appendRow([key, typeof settingsData[key] === 'object' ? JSON.stringify(settingsData[key]) : settingsData[key]]);
      // refresh data array so next iterations won't append duplicates if we modify same keys later
      data = sheet.getDataRange().getValues(); 
    }
  }
  return { success: true };
}

function checkAdminPin(pin) {
  var settings = getSettings();
  if (settings.pin === undefined || settings.pin === null) return true; // if no set, return true but usually should setup
  return settings.pin.toString() === pin.toString();
}

// Legacy handler for direct frontend save from EasyQR codebase
function handleSaveTemplate(payload) {
  var fileUrl = payload.imageSrc;
  var fileId = "";
  var base64Data;
  var mime;
  if (payload.imageSrc && payload.imageSrc.indexOf("data:image") === 0) {
    var split = payload.imageSrc.split(",");
    base64Data = split[1];
    mime = split[0].split(";")[0].split(":")[1];
    
    var folderId = PropertiesService.getScriptProperties().getProperty("TEMPLATES_FOLDER_ID");
    var folder = DriveApp.getFolderById(folderId);
    var blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mime, payload.name || "Template");
    var file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    fileId = file.getId();
    fileUrl = "https://drive.google.com/uc?id=" + fileId; 
  }

  var metadata = {
    id: payload.id,
    name: payload.name,
    fileId: fileId,
    fileUrl: fileUrl,
    qrX: payload.qrX,
    qrY: payload.qrY,
    qrWidth: payload.qrSize,
    qrHeight: payload.qrSize,
    outputWidth: payload.width,
    outputHeight: payload.height
  };

  var ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName(SHEET_NAME_TEMPLATES);
  var data = sheet.getDataRange().getValues();
  
  var found = false;
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(payload.id)) {
       found = true;
       updateTemplate(payload.id, metadata);
       break;
    }
  }
  
  if (!found && base64Data) {
     uploadTemplate(base64Data, payload.name, mime, metadata);
  } else if (!found && !base64Data) {
     var now = new Date().toISOString();
     sheet.appendRow([
      metadata.id,
      metadata.name,
      fileId,
      fileUrl,
      "", 
      metadata.qrX || 0,
      metadata.qrY || 0,
      metadata.qrWidth || 0,
      metadata.qrHeight || 0,
      metadata.outputWidth || 0,
      metadata.outputHeight || 0,
      "active", 
      now,
      now
    ]);
  }

  return { id: payload.id, url: fileUrl };
}

// --- Dynamic QR Analytics Functions ---

function handleDynamicRedirect(shortCode, e) {
  var ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
  if(!ssId) return ContentService.createTextOutput("System not configured");
  
  var ss = SpreadsheetApp.openById(ssId);
  var dSheet = ss.getSheetByName("DynamicQRs");
  var data = dSheet.getDataRange().getValues();
  
  var targetUrl = "";
  for (var i = 1; i < data.length; i++) {
    if (data[i][1] === shortCode && data[i][5] === "active") {
      targetUrl = String(data[i][2]);
      break;
    }
  }

  if (targetUrl) {
    // Log the scan
    var aSheet = ss.getSheetByName("Analytics");
    if(aSheet) {
       var userAgent = e.parameter.ua || "Unknown";
       aSheet.appendRow([Utilities.getUuid(), shortCode, new Date().toISOString(), userAgent]);
    }
    
    // Perform redirect using HTML meta refresh because headers cannot be modified directly for redirects easily
    var html = "<!DOCTYPE html><html><head><meta http-equiv='refresh' content='0;url=" + targetUrl + "'><script>window.location.href='" + targetUrl + "';</script></head><body>Redirecting...</body></html>";
    return HtmlService.createHtmlOutput(html);
  } else {
    return ContentService.createTextOutput("Dynamic QR not found or inactive.");
  }
}

function createDynamicQR(payload) {
  var ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName("DynamicQRs");
  
  var id = Utilities.getUuid();
  var shortCode = payload.shortCode || id.substring(0,6);
  var targetUrl = payload.targetUrl;
  var title = payload.title || "Untitled";
  var now = new Date().toISOString();
  
  sheet.appendRow([id, shortCode, targetUrl, title, now, "active"]);
  
  return { id: id, shortCode: shortCode, targetUrl: targetUrl };
}

function listDynamicQRs() {
  var ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName("DynamicQRs");
  var data = sheet.getDataRange().getValues();
  
  var qrs = [];
  for (var i = 1; i < data.length; i++) {
    if (data[i][5] === "deleted") continue;
    qrs.push({
      id: data[i][0],
      shortCode: data[i][1],
      targetUrl: data[i][2],
      title: data[i][3],
      createdAt: data[i][4],
      status: data[i][5]
    });
  }
  return qrs;
}

function deleteDynamicQR(id) {
  var ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName("DynamicQRs");
  var data = sheet.getDataRange().getValues();
  
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      sheet.getRange(i+1, 6).setValue("deleted"); // set status to deleted
      return { success: true };
    }
  }
  throw new Error("Dynamic QR not found");
}

function getAnalytics() {
  var ssId = PropertiesService.getScriptProperties().getProperty("DB_SHEET_ID");
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName("Analytics");
  if(!sheet) return [];
  var data = sheet.getDataRange().getValues();
  
  var analyticsData = [];
  for (var i = 1; i < data.length; i++) {
    analyticsData.push({
      id: data[i][0],
      shortCode: data[i][1],
      timestamp: data[i][2],
      userAgent: data[i][3]
    });
  }
  return analyticsData;
}
