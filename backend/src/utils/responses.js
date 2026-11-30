function successResponse(res, message, data = null, code = 200) {
    res.status(code).send({ message, status: code, data })
}

function errorResponse(res, message, code = 400) {
    res.status(code).send({ message, status: code })
}

module.exports = { successResponse, errorResponse }
