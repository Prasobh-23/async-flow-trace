function onTimeout() {
    console.log('Timeout executed')

    Promise.resolve().then(onPromiseResolved)
}

function onPromiseResolved() {
    console.log('Promise resolved')
}

setTimeout(onTimeout, 100)
