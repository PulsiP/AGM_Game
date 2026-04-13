// Variables globales que van siempre
let renderer;
let scene;
let camera;
let mixer;

const clock = new THREE.Clock();
let player;
let carModel;
let roadgroup;
let roadsideGroup;

let obstacleGroup;
let roadObstacles = [];
let roadTexture;
let grassTexture;
let sandTexture;
let pizzaGroup;
let roadPizzas = [];
let pizzaPrefab = null;
let pastaPrefab = null;


let currentLaneIndex = 1;
const lanePositions = [-4, 0, 4];
const carBasePosition = new THREE.Vector3(0, 2, 3.5);
const cameraBaseOffset = new THREE.Vector3(0, 4.8, 9.2);
const cameraLookOffset = new THREE.Vector3(0, 1.4, 1.0);
const maxCarYaw = 0.55;
const maxCarRoll = 0.12;
const baseForwardSpeed = 18;
const maxForwardSpeed = 70;
const speedIncreasePerSecond = 0.35;

const roadsideActors = [];
const roadsidePalette = [0xedede9, 0xffd166, 0xf4a261, 0xd8e2dc, 0xbde0fe, 0xe9c46a];
const roofPalette = [0x8b0000, 0xa44a3f, 0x6b705c, 0xbc4749, 0x9c6644];
const laneLineLength = 14;
const laneLineGap = 10;
const roadLength = 150;
const roadTextureRepeatY = 12;
const roadsideBaseSpacing = 5.2;
const obstacleCollisionDistance = 1.5;
const healerCollisionDistance = 1.0;

let obstacleSpawnTimer = 0.0;
let obstacleSpawnInterval = 0.9;

let pizzaSpawnTimer = 0.0;
let pizzaSpawnInterval = 40.0;
let elapsedGameTime = 0.0;
let currentForwardSpeed = baseForwardSpeed;
let currentObstacleSpawnInterval = obstacleSpawnInterval;
let currentPizzaSpawnInterval = pizzaSpawnInterval;


const raycaster = new THREE.Raycaster();
const direction = new THREE.Vector3(0, 0, -1);

let startingLives = 1;
let maxLives = 3;

let lives = startingLives;

let gameOver = false;
let score = 0;

let buildingParts = [];
let buildingPositionsL = [-11.5, 
                        -11.5, 
                        1.5,
                        15.5, 
                        3.5,
                        -27.5];

let buildingPositionsR= [11.5, 
                        11.5, 
                        -1.5,
                        34.5, 
                        23.5,
                        27.5];


let buildingRotations = [Math.PI/2, 
                         Math.PI/2, 
                         Math.PI/2,  
                         -Math.PI, 
                         Math.PI, 
                         -Math.PI/2,];

let startButton;
let isRunning = false;

let damageFlash;
const cameraTargetPosition = new THREE.Vector3();
const cameraLookTarget = new THREE.Vector3();


async function init()
{
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize( window.innerWidth, window.innerHeight );
    renderer.setPixelRatio(window.devicePixelRatio);

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.78;

    
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.72;
    renderer.setClearColor( new THREE.Color(0x87CEEB) );
    document.getElementById('container').appendChild( renderer.domElement );

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9ad0f5);
    scene.fog = new THREE.Fog(0x9ad0f5, 55, 75);

    // const loader = new THREE.RGBELoader();

    // loader.load('textures/sky2.hdr', function (texture) {
    //     texture.mapping = THREE.EquirectangularReflectionMapping;
    //     scene.background = texture;
    // });

    // scene.fog = new THREE.FogExp2(0x90e0ef, 0.03);
    



    const aspectRatio = window.innerWidth / window.innerHeight;
    camera = new THREE.PerspectiveCamera(50, aspectRatio, 0.1, 120);
    camera.position.copy(cameraBaseOffset);
    camera.lookAt(0, 1.2, 0);


    

    window.addEventListener('resize', updateAspectRatio );
    window.addEventListener('keydown', onKeyDown);

    bindEvents();

    startButton.disabled = true;
    startButton.textContent = "Loading...";

    damageFlash = document.getElementById('damageFlash');

}

function triggerDamageFlash() {
    if (!damageFlash) return;

    damageFlash.style.opacity = '1';

    clearTimeout(triggerDamageFlash.timeoutId);
    triggerDamageFlash.timeoutId = setTimeout(() => {
        damageFlash.style.opacity = '0';
    }, 140);
}

function createBackgroundCity() {
    const geometry = new THREE.BoxGeometry(20, 20, 5);
    const material = new THREE.MeshBasicMaterial({
        color: 0x6c757d
    });

    for (let i = -2; i <= 2; i++) {
        const building = new THREE.Mesh(geometry, material);
        building.position.set(-80, 10, i * 25); // lontani!
        scene.add(building);

        const buildingR = new THREE.Mesh(geometry, material);
        buildingR.position.set(80, 10, i * 25); // lontani!
        scene.add(buildingR);
    }

    
    const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 50),
    new THREE.MeshBasicMaterial({ color: 0xa0c4ff })
    );

    wall.position.set(-25, 25, 0);
    wall.rotation.y = Math.PI / 2;

    scene.add(wall);

    const wall2 = new THREE.Mesh(
        new THREE.PlaneGeometry(200, 50),
        new THREE.MeshBasicMaterial({ color: 0xa0c4ff })
    );

    wall2.position.set(25, 25, 0);
    wall2.rotation.y = -Math.PI / 2;


    scene.add(wall2);
}



async function preloadAssets() {
    await preloadBuildings();
    await preloadHealers();
    loadLights();
    loadRoad();
    loadGrass();
    await loadCar();
}

function preloadBuildings() {
        return new Promise((resolve, reject) => {
            const loader = new THREE.GLTFLoader();
            loader.load('models/6_buildings/scene.gltf', 
            function (gltf) {
                buildingParts = [];

                gltf.scene.traverse((child) => {
                    if (child.isMesh) {
                        buildingParts.push(child);
                    }
                });

                console.log("Mesh trovate:", buildingParts);
                resolve(buildingParts);
            },function (xhr) {
                if (xhr.total) {
                    console.log((xhr.loaded / xhr.total * 100) + '% loaded');
                }
            },
            function (error) {
                console.log('An error happened', error);
                reject(error);
            }
        );
    });
}

async function preloadHealers() {
    const [pizzaGLTF, pastaGLTF] = await Promise.all([
        preloadGLTF('models/pizza__and_pizza_box/scene.gltf'),
        preloadGLTF('models/pasta/scene.gltf')
    ]);

    pizzaPrefab = pizzaGLTF.scene;
    pastaPrefab = pastaGLTF.scene;

    [pizzaPrefab, pastaPrefab].forEach((prefab) => {
        prefab.traverse((child) => {
            if (!child.isMesh || !child.material) return;

            child.castShadow = true;
            child.receiveShadow = true;

            const materials = Array.isArray(child.material) ? child.material : [child.material];
            materials.forEach((material) => {
                if (!material) return;
                if (material.map) {
                    material.map.encoding = THREE.sRGBEncoding;
                }
                material.needsUpdate = true;
            });
        });
    });
}

function bindEvents() {
    startButton = document.getElementById("startButton");
    startButton.addEventListener("click", startGame);
}

function startGame() {
    resetGame();
    isRunning = true;
    startButton.textContent = "Rigioca";
    document.getElementById("startScreen").style.display = "none";
    document.getElementById("finalScore").style.display = "none";
    updateHud();
    clock.start();
}

function updateHud() {
    document.getElementById("lives").textContent = lives;
    document.getElementById("speed").textContent = currentForwardSpeed.toFixed(1);

}  

function resetGame() {

    lives = startingLives;
    score = 0;
    elapsedGameTime = 0.0;
    currentForwardSpeed = baseForwardSpeed;
    currentObstacleSpawnInterval = obstacleSpawnInterval;
    currentPizzaSpawnInterval = pizzaSpawnInterval;
    obstacleSpawnTimer = 0.0;
    pizzaSpawnTimer = 0.0;

    gameOver = false;
    currentLaneIndex = 1;

    if (player) {
        player.position.set(lanePositions[currentLaneIndex], 0, 0);
    }

    if (carModel) {
        carModel.position.copy(carBasePosition);
        carModel.rotation.set(0, Math.PI, 0);
    }

    if (camera) {
        camera.position.copy(cameraBaseOffset);
        camera.lookAt(0, cameraLookOffset.y, carBasePosition.z - 2.5);
    }

    // Rimuove tutti gli ostacoli e pizze esistenti
    roadObstacles.forEach(obstacle => obstacleGroup.remove(obstacle));
    roadObstacles = [];
    roadPizzas.forEach(pizza => pizzaGroup.remove(pizza));
    roadPizzas = [];

    roadsideActors.forEach((actor) => roadsideGroup.remove(actor));
    roadsideActors.length = 0;

    if (roadsideGroup) {
        populateRoadside();
    }
}

// UTILS 
function createObstacle() {
    const geometry = new THREE.BoxGeometry(1.5, 1.5, 1.5);
    const material = new THREE.MeshStandardMaterial({ color: 0xff0000 });
    const obstacle = new THREE.Mesh(geometry, material);
    obstacle.position.set(0, 0.75, -20);
    return obstacle;
}


function createRandomBuilding(side) {
    //const floors = 2 + Math.floor(Math.random() * 4);
    //const bodyColor = roadsidePalette[Math.floor(Math.random() * roadsidePalette.length)];
    //const roofColor = roofPalette[Math.floor(Math.random() * roofPalette.length)];
    const building = createMeshBuilding(side) //;|| createItalianBuilding(floors, bodyColor, roofColor);
    return building;
}

function createMeshBuilding(side) {
    if (!buildingParts.length) {
        return null;
    }

    const index = Math.floor(Math.random() * buildingParts.length);
    const meshPart = buildingParts[index];
    if (!meshPart) {
        return null;
    }

    const building = meshPart.clone();

    if (side > 0){
        building.position.x = buildingPositionsL[index];


        building.scale.set(0.08, 0.08, 0.08);

        building.rotation.set(0, buildingRotations[index], 0);
    }
    else {
        building.position.x = buildingPositionsR[index];
        building.scale.set(0.08, 0.08, 0.08);
        building.rotation.set(0, -buildingRotations[index], 0);
    }
    
    return building;
}


function createFlag(colors = [0x009246, 0xf7f7f2, 0xce2b37], poleHeight = 2.9) {
    const flag = new THREE.Group();

    // crea il polo della bandiera
    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, poleHeight),
        new THREE.MeshStandardMaterial({ color: 0xd9d9d9, roughness: 0.5 })
    );
    pole.position.set(0, poleHeight / 2 + 0.35, 0);
    flag.add(pole);
    
    colors.forEach((color, index) => {      
        const panel = new THREE.Mesh(
            new THREE.BoxGeometry(0.35, 0.7, 0.03),
            new THREE.MeshStandardMaterial({ color, roughness: 0.8 })
        );
        panel.position.set(0.18 + index * 0.36, poleHeight + 0.2, 0);
        flag.add(panel);
    });
    
    return flag;
}

function createRandomFlag() {
    const colors = [0x009246, 0xf7f7f2, 0xce2b37];
    const poleHeight = 2.4 + Math.random() * 1.6;
    const flag = createFlag(colors, poleHeight);
    flag.rotation.y = Math.random() < 0.5 ? 0.1 : -0.1;
    return flag;
}

function updateAspectRatio() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}

async function loadScene() {
    roadgroup = new THREE.Group();
    scene.add(roadgroup);

    roadsideGroup = new THREE.Group();
    scene.add(roadsideGroup);

    obstacleGroup = new THREE.Group();
    scene.add(obstacleGroup);

    pizzaGroup = new THREE.Group();
    scene.add(pizzaGroup);

    player = new THREE.Group();
    player.position.x = lanePositions[currentLaneIndex];
    scene.add(player);

    await preloadAssets();


    populateRoadside();
    createBackgroundCity();
    //loadSea();


    startButton.disabled = false;
    startButton.textContent = "Start";
    
}

function loadLights(){
    // const light = new THREE.DirectionalLight(0xffffff, 0.75);
    // light.position.set(5, 10, 5);
    // scene.add(light);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.1);
    keyLight.position.set(8, 14, 6);
    keyLight.castShadow = true;

    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;

    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 40;

    keyLight.shadow.bias = -0.00015;
    keyLight.shadow.normalBias = 0.02;

    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbfe3ff, 0.35);
    fillLight.position.set(-10, 8, 4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.45);
    rimLight.position.set(0, 6, -12);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0xbfe8ff, 0xd9c7a1, 0.28);
    scene.add(hemiLight);





}

function loadRoad(){

    const textureLoader = new THREE.TextureLoader();
    roadTexture = textureLoader.load('textures/road.jpg');
    roadTexture.wrapS = THREE.RepeatWrapping;
    roadTexture.wrapT = THREE.RepeatWrapping;
    roadTexture.repeat.set(1, roadTextureRepeatY);

    const road = new THREE.Mesh(
    new THREE.BoxGeometry(12, 0.4, roadLength),
    new THREE.MeshStandardMaterial({
        //color: 0x444444,
        metalness: 0.15,
        roughness: 0.9,
        map: roadTexture
        })
    );
    road.position.set(0, -0.2, 0);
    roadgroup.add(road);

    const sideStripMaterial = new THREE.MeshStandardMaterial({ color: 0x495057 });
    const sideStripGeometry = new THREE.BoxGeometry(0.4, 2.12, 150);

    const leftStrip = new THREE.Mesh(sideStripGeometry, sideStripMaterial);
    leftStrip.position.set(-6.1, 0.00, 0);
    roadgroup.add(leftStrip);

    const rightStrip = leftStrip.clone();
    rightStrip.position.set(6.1, 0.00, 0);
    roadgroup.add(rightStrip);

    const laneLineGeometry = new THREE.PlaneGeometry(0.15, laneLineLength);
    const laneLineMaterial = new THREE.MeshStandardMaterial({
        color: 0xe8e8e8,
        transparent: true,
        opacity: 0.7,
        roughness: 0.85,
        metalness: 0
    });


    [-2, 2].forEach((x) => {
        for (let z = -60; z <= 60; z += laneLineLength + laneLineGap) {
            const line = new THREE.Mesh(laneLineGeometry, laneLineMaterial);
            line.rotation.x = -Math.PI / 2;
            line.position.set(x, 0.01, z);
            roadgroup.add(line);
        }
    });
}



function loadGrass() {
    const loader = new THREE.TextureLoader();

    grassTexture = loader.load('textures/stones/PavingStones150_2K-JPG_Color.jpg');
    const grassNormalMap = loader.load('textures/stones/PavingStones150_2K-JPG_NormalGL.jpg');
    const grassRoughnessMap = loader.load('textures/stones/PavingStones150_2K-JPG_Roughness.jpg');

    grassTexture.encoding = THREE.sRGBEncoding;
    grassTexture.wrapS = grassTexture.wrapT = THREE.RepeatWrapping;
    grassTexture.repeat.set(5, 16);

    grassNormalMap.wrapS = grassNormalMap.wrapT = THREE.RepeatWrapping;
    grassNormalMap.repeat.set(5, 16);

    grassRoughnessMap.wrapS = grassRoughnessMap.wrapT = THREE.RepeatWrapping;
    grassRoughnessMap.repeat.set(5, 16);

    const grassMaterial = new THREE.MeshStandardMaterial({
        map: grassTexture,
        normalMap: grassNormalMap,
        roughnessMap: grassRoughnessMap,
        roughness: 1
    });

    const grassLeft = new THREE.Mesh(
        new THREE.PlaneGeometry(80, roadLength),
        grassMaterial
    );
    grassLeft.rotation.x = -Math.PI / 2;
    grassLeft.position.set(-40, -0.11, 0);
    scene.add(grassLeft);

    const grassRight = new THREE.Mesh(
        new THREE.PlaneGeometry(80, roadLength),
        grassMaterial
    );
    grassRight.rotation.x = -Math.PI / 2;
    grassRight.position.set(40, -0.11, 0);
    scene.add(grassRight);

    // const grassBase = new THREE.Mesh(
    //     new THREE.BoxGeometry(50, 0.12, roadLength),
    //     new THREE.MeshStandardMaterial({ color: 0x7ba05b, roughness: 1 })
    // );
    // grassBase.position.set(-31, -0.18, 0);
    // scene.add(grassBase);
}


function loadCar() {
    return new Promise((resolve, reject) => {
        const model = 'models/polski_fiat_fiat_126p/scene.gltf';
        const manager = new THREE.LoadingManager();
        const loader = new THREE.GLTFLoader(manager);
        const lastSlashIndex = model.lastIndexOf('/');
        const resourcePath = lastSlashIndex >= 0 ? model.slice(0, lastSlashIndex + 1) : '';

        if (resourcePath) {
            loader.setResourcePath(resourcePath);
        }

        manager.setURLModifier(function (url) {
            const separator = url.includes('?') ? '&' : '?';
            return `${url}${separator}v=${Date.now()}`;
        });

        loader.load(
            model,
            function (gltf) {
                const object = gltf.scene;
                carModel = object;
                object.position.copy(carBasePosition);
                object.rotation.set(0, Math.PI, 0);
                object.scale.set(1.3, 1.3, 1.3);

                object.traverse(function (child) {
                    if (!child.isMesh || !child.material) return;

                    const materials = Array.isArray(child.material) ? child.material : [child.material];

                    child.castShadow = true;
                    child.receiveShadow = true;

                    materials.forEach(function (material) {
                        const materialName = (material.name || '').toLowerCase();

                        if (materialName.includes('paint') || materialName.includes('car')) {
                            material.color = new THREE.Color(0xb7efc5);
                            material.needsUpdate = true;
                        }
                    });
                });

                player.add(object);
                resolve(object);
            },
            function (xhr) {
                if (xhr.total) {
                    console.log((xhr.loaded / xhr.total * 100) + '% loaded');
                }
            },
            function (error) {
                console.log('An error happened', error);
                reject(error);
            }
        );
    });
}

function onKeyDown(event) {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        currentLaneIndex = Math.max(0, currentLaneIndex - 1);
    }

    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        currentLaneIndex = Math.min(lanePositions.length - 1, currentLaneIndex + 1);
    }
}

function populateRoadside() {
    for (let i = 0; i < 32; i++) {
        const zPosition = -16 - i * roadsideBaseSpacing;
        spawnRoadsideActor(1, zPosition);
        spawnRoadsideActor(-1, zPosition);
    }
}

function populateRoad() {
    for (let i = 0; i < 10; i++) {
        
        spawnObstacle();
    }
}


function spawnObstacle() {

    const obstacleLaneX = lanePositions[Math.floor(Math.random() * 3)];
    const obstacle = createObstacle();
    obstacle.position.set(obstacleLaneX, 0.75, -120);
    obstacleGroup.add(obstacle);

    roadObstacles.push(obstacle);
    

}


function spawnRoadsideActor(side, zPosition) {
    const actorType = Math.random() < 1.0 ? 'building' : 'flag';
    const actor = actorType === 'building' ? createRandomBuilding(side) : createRandomFlag();
    if (!actor) {
        return;
    }
    const xBase = side < 0 ? -11.5 - Math.random() * 3.5 : 11.5 + Math.random() * 4.5;

    actor.position.z = zPosition;
    actor.userData.side = side;
    actor.userData.type = actorType;
    roadsideGroup.add(actor);
    roadsideActors.push(actor);
}

function recycleRoadsideActor(actor, spawnZ) {
    roadsideGroup.remove(actor);
    const index = roadsideActors.indexOf(actor);
    if (index >= 0) roadsideActors.splice(index, 1);
    spawnRoadsideActor(actor.userData.side, spawnZ);
}

function updateRoadMovement(delta) {
    const recycleThreshold = 50;
    let furthestZ = 0;

    if (roadTexture) {
        roadTexture.offset.y += (currentForwardSpeed * delta / roadLength) * roadTextureRepeatY;
    }

    if (grassTexture) {
        grassTexture.offset.y += (currentForwardSpeed * delta / roadLength) * 16;
    }

    if (sandTexture) {
        sandTexture.offset.y += (currentForwardSpeed * delta / roadLength) * 16;
    }

    roadgroup.children.forEach((child) => {
        if (child.geometry && child.geometry.type === 'PlaneGeometry') {
            child.position.z += currentForwardSpeed * delta;
            if (child.position.z > 70) {
                child.position.z -= 7 * (laneLineLength + laneLineGap);
            }
        }
    });

    roadsideActors.forEach((actor) => {
        actor.position.z += currentForwardSpeed * delta;
        furthestZ = Math.min(furthestZ, actor.position.z);
    });

    const spacingRatio = (currentForwardSpeed - baseForwardSpeed) / (maxForwardSpeed - baseForwardSpeed || 1);
    const spawnSpacing = THREE.MathUtils.lerp(roadsideBaseSpacing, 2.8, spacingRatio);
    const actorsToRecycle = roadsideActors
        .filter((actor) => actor.position.z > recycleThreshold)
        .sort((actorA, actorB) => actorA.position.z - actorB.position.z);

    let nextSpawnZ = furthestZ - spawnSpacing;
    actorsToRecycle.forEach((actor) => {
        recycleRoadsideActor(actor, nextSpawnZ);
        nextSpawnZ -= spawnSpacing;
    });
}

function updatePlayerAndCamera(delta) {
    if (!player || !carModel) return;

    const targetLaneX = lanePositions[currentLaneIndex];
    const laneDelta = targetLaneX - player.position.x;

    // Lerp per la posizione laterale della macchina: player.position.x si avvicina a targetLaneX con una velocità basata su delta
    player.position.x = THREE.MathUtils.lerp(player.position.x, targetLaneX, delta * 6);
    // lerp : Interpola linealmente entre dos valores
    // clamp : Restringe un valor entre un rango mínimo y máximo

    // La macchina si inclina un poco quando cambia corsia, in base a quanto è grande il cambio di corsia (laneDelta) e limitando l’inclinazione massima a maxCarYaw
    const targetYaw = THREE.MathUtils.clamp(-laneDelta * 0.08, -maxCarYaw, maxCarYaw);
    const targetRoll = THREE.MathUtils.clamp(laneDelta * 0.04, -maxCarRoll, maxCarRoll);

    //  Lerp per la rotazione: carModel.rotation.y si avvicina a Math.PI + targetYaw 
    // (Math.PI perché il modello è orientato al contrario) con una velocità basata su delta
    carModel.rotation.y = THREE.MathUtils.lerp(carModel.rotation.y, Math.PI + targetYaw, delta * 7);
    carModel.rotation.z = THREE.MathUtils.lerp(carModel.rotation.z, targetRoll, delta * 8);

    cameraTargetPosition.set(
        player.position.x,
        cameraBaseOffset.y,
        cameraBaseOffset.z
    );
    cameraLookTarget.set(
        player.position.x,
        cameraLookOffset.y,
        carBasePosition.z - 2.5
    );

    camera.position.lerp(cameraTargetPosition, delta * 3.5);
    camera.lookAt(cameraLookTarget);
}


function updateObstacles(delta) {
    obstacleSpawnTimer += delta;
    if (obstacleSpawnTimer >= currentObstacleSpawnInterval) {
        spawnObstacle();
        obstacleSpawnTimer = 0;
    }

    for (let index = roadObstacles.length - 1; index >= 0; index--) {
        const obstacle = roadObstacles[index];
        obstacle.position.z += currentForwardSpeed * delta;

        // Rimuoviamo l'ostacolo solo quando ha davvero superato la camera.
        if (obstacle.position.z > camera.position.z + 6) {
            obstacleGroup.remove(obstacle);
            roadObstacles.splice(index, 1);
        }
    }
}

function spawnPizza(){
    const healerLaneX = lanePositions[Math.floor(Math.random() * 3)];
    const usePizza = Math.random() < 0.5;
    const source = usePizza ? pizzaPrefab : pastaPrefab;
    if (!source) {
        return;
    }

    const healer = source.clone(true);
    healer.position.set(healerLaneX, 0, -120);
    healer.rotation.set(0, Math.PI, 0);
    healer.scale.setScalar(usePizza ? 0.9 : 5.9);
    healer.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
    });
    pizzaGroup.add(healer);
    roadPizzas.push(healer);
}


function updatePizza(delta) {
    pizzaSpawnTimer += delta;
    if (pizzaSpawnTimer >= currentPizzaSpawnInterval) {
        spawnPizza();
        console.log("Pizza Spawned!");
        pizzaSpawnTimer = 0;
    }

    for (let index = roadPizzas.length - 1; index >= 0; index--) {
        const pizza = roadPizzas[index];

        pizza.position.z += currentForwardSpeed * delta;
        pizza.rotation.y += delta *2;

        if (pizza.position.z > camera.position.z + 6) {
            pizzaGroup.remove(pizza);
            roadPizzas.splice(index, 1);
        }
    }
}

function findTrackedParent(object, trackedObjects) {
    let current = object;

    while (current) {
        if (trackedObjects.includes(current)) {
            return current;
        }
        current = current.parent;
    }

    return null;
}

function intersectsPlayerHealer(healer) {
    const playerBox = new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(player.position.x, 0.9, carBasePosition.z),
        new THREE.Vector3(2.2, 2.0, 3.2)
    );
    const healerBox = new THREE.Box3().setFromObject(healer);

    return playerBox.intersectsBox(healerBox);
}

function intersectsPlayerObstacle(obstacle) {
    const playerBox = new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(player.position.x, 0.9, carBasePosition.z),
        new THREE.Vector3(2.1, 1.9, 3.0)
    );
    const obstacleBox = new THREE.Box3().setFromObject(obstacle);

    return playerBox.intersectsBox(obstacleBox);
}

function checkCollisions() {
    for (let index = roadObstacles.length - 1; index >= 0; index--) {
        const obstacle = roadObstacles[index];

        if (!intersectsPlayerObstacle(obstacle)) continue;

        console.log("Collision detected!");
        obstacleGroup.remove(obstacle);
        roadObstacles.splice(index, 1);
        onObstacleCollision();
        break;
    }

    for (let index = roadPizzas.length - 1; index >= 0; index--) {
        const healer = roadPizzas[index];

        if (!intersectsPlayerHealer(healer)) continue;

        console.log("Healer collected!");
        pizzaGroup.remove(healer);
        roadPizzas.splice(index, 1);
        onHealerCollected();
        break;
    }

}

function onHealerCollected() {
    if (lives < maxLives) {
        if (Math.random() < 0.5) {
            lives++;
        }
        //lives++;
        score += 50;
        console.log(`Healer collected! Lives: ${lives}`);

    }
}

function onObstacleCollision() {
    lives--;
    triggerDamageFlash();

    console.log(`Lives remaining: ${lives}`);
    
    if (lives <= 0) {
        gameOver = true;
        console.log("Game Over!");
    }
}

function updateGameSpeed(delta) {
    elapsedGameTime += delta;
    currentForwardSpeed = Math.min(
        maxForwardSpeed,
        baseForwardSpeed + elapsedGameTime * speedIncreasePerSecond
    );

    const speedRatio = (currentForwardSpeed - baseForwardSpeed) / (maxForwardSpeed - baseForwardSpeed || 1);
    currentObstacleSpawnInterval = THREE.MathUtils.lerp(obstacleSpawnInterval, 0.45, speedRatio);
    currentPizzaSpawnInterval = THREE.MathUtils.lerp(pizzaSpawnInterval, 12.0, speedRatio);
}

function render()
{
    requestAnimationFrame( render );
    if (!isRunning) {
        
        return;
    }
    if (gameOver) {
        isRunning = false;
        document.getElementById("finalScoreValue").textContent = Math.trunc(score);
        document.getElementById("finalScore").style.display = "block";
        document.getElementById("startScreen").style.display = "flex";
        return; // Ferma il ciclo di rendering
    }

    const delta = clock.getDelta(); // Tiempo en segundos desde el último frame
    if (mixer) mixer.update(delta);

    score += 0.1 * (currentForwardSpeed/maxForwardSpeed); // Aumenta el puntaje basado en la velocidad y el tiempo transcurrido

    document.getElementById("lives").textContent = lives;
    document.getElementById("speed").textContent = currentForwardSpeed.toFixed(1);
    document.getElementById("score").textContent = Math.trunc(score);

    updateGameSpeed(delta);
    updateRoadMovement(delta);
    updatePlayerAndCamera(delta);
    updateObstacles(delta);
    updatePizza(delta);
    checkCollisions();
    
    renderer.render( scene, camera );
}

//let player;
init();

loadScene();

render();
