const { initializeApp } = require('firebase-admin/app')
initializeApp()

exports.onApplicationStatusChange = require('./applications').onStatusChange
exports.onNewApplication          = require('./applications').onNewApplication
exports.onNewMessage              = require('./messaging').onNewMessage
exports.searchProperties          = require('./properties').searchProperties
exports.setUserRole               = require('./setRole').setUserRole
