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
