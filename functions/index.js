'use strict';

const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const logger = require('firebase-functions/logger');
const { cleanupExpiredDeliveries, TIME_ZONE } = require('./cleanup.cjs');

initializeApp();

exports.cleanupExpiredDeliveries = onSchedule({
  schedule:'*/15 * * * *',
  timeZone:TIME_ZONE,
  region:'southamerica-east1',
  timeoutSeconds:300,
  memory:'256MiB',
  maxInstances:1,
  concurrency:1,
  retryCount:3,
  minBackoffSeconds:60,
  maxBackoffSeconds:300
},async()=>{
  try {
    const stats=await cleanupExpiredDeliveries(getFirestore());
    logger.info('Delivery cleanup completed.',stats);
  } catch(error){
    logger.error('Delivery cleanup requires retry.',error.stats||{});
    throw error;
  }
});

// Optional CRM integration. Secrets are configured only on the server.
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret, defineString } = require('firebase-functions/params');
const { createWebhook, firestorePersistence } = require('./crm-whatsapp.cjs');
const crmWaSecret=defineSecret('CRM_WHATSAPP_APP_SECRET');
const crmWaVerify=defineSecret('CRM_WHATSAPP_VERIFY_TOKEN');
const crmWaAccount=defineString('CRM_WHATSAPP_ACCOUNT_ID',{default:''});
const crmWaPhone=defineString('CRM_WHATSAPP_PHONE_NUMBER_ID',{default:''});
exports.crmWhatsAppWebhook=onRequest({region:'southamerica-east1',secrets:[crmWaSecret,crmWaVerify],maxInstances:3,timeoutSeconds:60},createWebhook({
 getConfig:()=>({appSecret:crmWaSecret.value(),verifyToken:crmWaVerify.value(),accountId:crmWaAccount.value(),phoneNumberId:crmWaPhone.value()}),
 persist:event=>firestorePersistence(getFirestore())(event)
}));
