function gltfLoader(modelPath, options = {}) {
    const manager = new THREE.LoadingManager();
    const loader = new THREE.GLTFLoader(manager);
    const lastSlashIndex = modelPath.lastIndexOf('/');
    const resourcePath = lastSlashIndex >= 0 ? modelPath.slice(0, lastSlashIndex + 1) : '';
    const {
        parent = scene,
        position = new THREE.Vector3(),
        rotation = new THREE.Euler(),
        scale = new THREE.Vector3(1, 1, 1),
        castShadow = false,
        receiveShadow = false,
        onTraverse = null,
        onLoad = null,
        onProgress = null,
        onError = null
    } = options;

    if (resourcePath) {
        loader.setResourcePath(resourcePath);
    }

    // Evita risposte 304 problematiche del dev server locale sulle texture del GLTF.
    manager.setURLModifier(function (url) {
        const separator = url.includes('?') ? '&' : '?';
        return `${url}${separator}v=${Date.now()}`;
    });

    const container = new THREE.Group();
    container.position.copy(position);
    container.rotation.copy(rotation);
    container.scale.copy(scale);
    parent.add(container);

    loader.load(
        modelPath,
        function (gltf) {
            const object = gltf.scene;

            object.traverse(function (child) {
                if (!child.isMesh) return;

                child.castShadow = castShadow;
                child.receiveShadow = receiveShadow;

                const materials = Array.isArray(child.material) ? child.material : [child.material];
                materials.forEach(function (material) {
                    if (!material) return;

                    if (material.map) {
                        material.map.encoding = THREE.sRGBEncoding;
                    }

                    material.needsUpdate = true;
                });

                if (onTraverse) {
                    onTraverse(child, gltf);
                }
            });

            container.add(object);

            if (onLoad) {
                onLoad(object, gltf, container);
            }
        },
        function (xhr) {
            if (onProgress) {
                onProgress(xhr);
            }
        },
        function (error) {
            console.error(`Errore caricamento GLTF: ${modelPath}`, error);
            if (onError) {
                onError(error);
            }
        }
    );

    return container;
}

function preloadGLTF(modelPath) {
    return new Promise((resolve, reject) => {
        const manager = new THREE.LoadingManager();
        const loader = new THREE.GLTFLoader(manager);
        const lastSlashIndex = modelPath.lastIndexOf('/');
        const resourcePath = lastSlashIndex >= 0 ? modelPath.slice(0, lastSlashIndex + 1) : '';

        if (resourcePath) {
            loader.setResourcePath(resourcePath);
        }

        manager.setURLModifier(function (url) {
            const separator = url.includes('?') ? '&' : '?';
            return `${url}${separator}v=${Date.now()}`;
        });

        loader.load(
            modelPath,
            function (gltf) {
                resolve(gltf);
            },
            undefined,
            function (error) {
                console.error(`Errore preload GLTF: ${modelPath}`, error);
                reject(error);
            }
        );
    });
}
