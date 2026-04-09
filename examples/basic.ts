setTimeout(() => {
    console.log('Timeout executed')

    Promise.resolve().then(() => {
        console.log('Promise resolved')
    })
}, 100)