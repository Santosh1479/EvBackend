const dns = require('dns');
dns.setServers(['8.8.8.8','8.8.4.4']);
const mongoose = require('mongoose');

function connecttoDB() {
    mongoose.connect(`${process.env.MONGO_URI}/EV_User`,
    ).then(() => {
        console.log("connec db done")
    }).catch(err => console.log(err));
}

module.exports = connecttoDB;