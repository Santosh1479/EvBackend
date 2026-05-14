
const mongoose = require('mongoose');

function connecttoDB() {
    mongoose.connect(`${process.env.MONGO_URI}/EV_User`,
    ).then(() => {
        console.log("connec db done")
    }).catch(err => console.log(err));
}

module.exports = connecttoDB;