import { useState, useEffect } from "react";
import "./App.css";
import axios from "axios";
import { Search, Car, Filter, Plus, Eye, Edit, Trash2, Star, Calendar, Gauge, Fuel, Settings } from "lucide-react";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { Textarea } from "./components/ui/textarea";
import { Label } from "./components/ui/label";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [cars, setCars] = useState([]);
  const [filteredCars, setFilteredCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({
    brand: "",
    minPrice: "",
    maxPrice: "",
    minYear: "",
    maxYear: "",
    fuelType: "",
    maxMileage: ""
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedCar, setSelectedCar] = useState(null);
  const [stats, setStats] = useState({});

  // Sample car data to populate initially
  const sampleCars = [
    {
      brand: "Mercedes-Benz",
      model: "Classe C 220d",
      year: 2021,
      price: 45000,
      mileage: 25000,
      fuel_type: "Diesel",
      transmission: "Automatique",
      color: "Gris Métallisé",
      description: "Mercedes-Benz Classe C en excellent état, entretien régulier, véhicule non fumeur. Toutes options, GPS, caméra de recul.",
      image_url: "https://images.unsplash.com/photo-1618418721668-0d1f72aa4bab?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2Mzl8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBjYXJzfGVufDB8fHx8MTc1NTgwNDYxMHww&ixlib=rb-4.1.0&q=85"
    },
    {
      brand: "Lamborghini",
      model: "Huracán LP 610-4",
      year: 2020,
      price: 180000,
      mileage: 8500,
      fuel_type: "Essence",
      transmission: "Automatique",
      color: "Gris",
      description: "Lamborghini Huracán exceptionnelle, très peu roulée, état collector. Toutes révisions effectuées chez Lamborghini.",
      image_url: "https://images.unsplash.com/photo-1519245659620-e859806a8d3b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2Mzl8MHwxfHNlYWJjaHwzfHxsdXh1cnklMjBjYXJzfGVufDB8fHx8MTc1NTgwNDYxMHww&ixlib=rb-4.1.0&q=85"
    },
    {
      brand: "Lamborghini",
      model: "Huracán LP 610-4",
      year: 2019,
      price: 165000,
      mileage: 12000,
      fuel_type: "Essence",
      transmission: "Automatique",
      color: "Orange",
      description: "Superbe Lamborghini Huracán orange, configuration rare. Véhicule impeccable, jamais accidenté.",
      image_url: "https://images.unsplash.com/photo-1517779894653-4c49f68b4d66?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2Mzl8MHwxfHNlYXJjaHw0fHxsdXh1cnklMjBjYXJzfGVufDB8fHx8MTc1NTgwNDYxMHww&ixlib=rb-4.1.0&q=85"
    },
    {
      brand: "Range Rover",
      model: "Sport HSE",
      year: 2022,
      price: 85000,
      mileage: 15000,
      fuel_type: "Hybride",
      transmission: "Automatique",
      color: "Blanc",
      description: "Range Rover Sport HSE hybride, consommation réduite, confort exceptionnel. Garantie constructeur.",
      image_url: "https://images.unsplash.com/photo-1690801577571-8649d808103d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDN8MHwxfHNlYXJjaHwzfHxtb2Rlcm4lMjB2ZWhpY2xlc3xlbnwwfHx8fDE3NTU4MDQ2MjR8MA&ixlib=rb-4.1.0&q=85"
    },
    {
      brand: "Mercedes-AMG",
      model: "GT S",
      year: 2021,
      price: 125000,
      mileage: 18000,
      fuel_type: "Essence",
      transmission: "Automatique",
      color: "Noir",
      description: "Mercedes-AMG GT S, performance pure. Son V8 biturbo exceptionnel, tenue de route parfaite.",
      image_url: "https://images.unsplash.com/photo-1594420307817-3b626ca9578a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDN8MHwxfHNlYXJjaHw0fHxtb2Rlcm4lMjB2ZWhpY2xlc3xlbnwwfHx8fDE3NTU4MDQ2MjR8MA&ixlib=rb-4.1.0&q=85"
    }
  ];

  const [newCar, setNewCar] = useState({
    brand: "",
    model: "",
    year: new Date().getFullYear(),
    price: "",
    mileage: "",
    fuel_type: "Essence",
    transmission: "Manuelle",
    color: "",
    description: "",
    image_url: ""
  });

  useEffect(() => {
    loadCars();
    loadStats();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [cars, searchTerm, filters]);

  const loadCars = async () => {
    try {
      const response = await axios.get(`${API}/cars`);
      if (response.data.length === 0) {
        // If no cars exist, populate with sample data
        await populateSampleData();
      } else {
        setCars(response.data);
      }
    } catch (error) {
      console.error("Erreur lors du chargement des voitures:", error);
      // In case of error, use sample data
      setCars(sampleCars.map(car => ({ ...car, id: Math.random().toString(36).substr(2, 9) })));
    } finally {
      setLoading(false);
    }
  };

  const populateSampleData = async () => {
    try {
      for (const car of sampleCars) {
        await axios.post(`${API}/cars`, car);
      }
      const response = await axios.get(`${API}/cars`);
      setCars(response.data);
    } catch (error) {
      console.error("Erreur lors de la population des données:", error);
      setCars(sampleCars.map(car => ({ ...car, id: Math.random().toString(36).substr(2, 9) })));
    }
  };

  const loadStats = async () => {
    try {
      const response = await axios.get(`${API}/cars/stats/overview`);
      setStats(response.data);
    } catch (error) {
      console.error("Erreur lors du chargement des statistiques:", error);
    }
  };

  const applyFilters = () => {
    let filtered = cars;

    // Search term filter
    if (searchTerm) {
      filtered = filtered.filter(car =>
        car.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
        car.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
        car.color.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Other filters
    if (filters.brand) {
      filtered = filtered.filter(car => car.brand.toLowerCase().includes(filters.brand.toLowerCase()));
    }
    if (filters.minPrice) {
      filtered = filtered.filter(car => car.price >= parseFloat(filters.minPrice));
    }
    if (filters.maxPrice) {
      filtered = filtered.filter(car => car.price <= parseFloat(filters.maxPrice));
    }
    if (filters.minYear) {
      filtered = filtered.filter(car => car.year >= parseInt(filters.minYear));
    }
    if (filters.maxYear) {
      filtered = filtered.filter(car => car.year <= parseInt(filters.maxYear));
    }
    if (filters.fuelType) {
      filtered = filtered.filter(car => car.fuel_type === filters.fuelType);
    }
    if (filters.maxMileage) {
      filtered = filtered.filter(car => car.mileage <= parseInt(filters.maxMileage));
    }

    setFilteredCars(filtered);
  };

  const handleAddCar = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/cars`, {
        ...newCar,
        price: parseFloat(newCar.price),
        year: parseInt(newCar.year),
        mileage: parseInt(newCar.mileage)
      });
      setNewCar({
        brand: "",
        model: "",
        year: new Date().getFullYear(),
        price: "",
        mileage: "",
        fuel_type: "Essence",
        transmission: "Manuelle",
        color: "",
        description: "",
        image_url: ""
      });
      setShowAddForm(false);
      loadCars();
      loadStats();
    } catch (error) {
      console.error("Erreur lors de l'ajout de la voiture:", error);
    }
  };

  const handleDeleteCar = async (carId) => {
    try {
      await axios.delete(`${API}/cars/${carId}`);
      loadCars();
      loadStats();
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(price);
  };

  const formatMileage = (mileage) => {
    return new Intl.NumberFormat('fr-FR').format(mileage) + ' km';
  };

  const getFuelIcon = (fuelType) => {
    switch (fuelType) {
      case 'Électrique': return '⚡';
      case 'Hybride': return '🔋';
      case 'Diesel': return '⛽';
      default: return '⛽';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="text-center">
          <Car className="w-16 h-16 mx-auto mb-4 text-blue-600 animate-bounce" />
          <p className="text-xl font-semibold text-slate-700">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white shadow-lg border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-600 rounded-xl">
                <Car className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-slate-900">AutoVente Pro</h1>
                <p className="text-slate-600">Votre collection de véhicules d'exception</p>
              </div>
            </div>
            <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
              <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300">
                  <Plus className="w-5 h-5 mr-2" />
                  Ajouter une voiture
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" onInteractOutside={(e) => e.preventDefault()}>
                <DialogHeader>
                  <DialogTitle>Ajouter une nouvelle voiture</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddCar} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="brand">Marque</Label>
                      <Input
                        id="brand"
                        value={newCar.brand}
                        onChange={(e) => setNewCar({...newCar, brand: e.target.value})}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="model">Modèle</Label>
                      <Input
                        id="model"
                        value={newCar.model}
                        onChange={(e) => setNewCar({...newCar, model: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="year">Année</Label>
                      <Input
                        id="year"
                        type="number"
                        value={newCar.year}
                        onChange={(e) => setNewCar({...newCar, year: e.target.value})}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="price">Prix (€)</Label>
                      <Input
                        id="price"
                        type="number"
                        value={newCar.price}
                        onChange={(e) => setNewCar({...newCar, price: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="mileage">Kilométrage</Label>
                      <Input
                        id="mileage"
                        type="number"
                        value={newCar.mileage}
                        onChange={(e) => setNewCar({...newCar, mileage: e.target.value})}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="color">Couleur</Label>
                      <Input
                        id="color"
                        value={newCar.color}
                        onChange={(e) => setNewCar({...newCar, color: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="fuel_type">Carburant</Label>
                      <Select value={newCar.fuel_type} onValueChange={(value) => setNewCar({...newCar, fuel_type: value})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Essence">Essence</SelectItem>
                          <SelectItem value="Diesel">Diesel</SelectItem>
                          <SelectItem value="Électrique">Électrique</SelectItem>
                          <SelectItem value="Hybride">Hybride</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="transmission">Transmission</Label>
                      <Select value={newCar.transmission} onValueChange={(value) => setNewCar({...newCar, transmission: value})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Manuelle">Manuelle</SelectItem>
                          <SelectItem value="Automatique">Automatique</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="image_url">URL de l'image</Label>
                    <Input
                      id="image_url"
                      value={newCar.image_url}
                      onChange={(e) => setNewCar({...newCar, image_url: e.target.value})}
                      placeholder="https://..."
                    />
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={newCar.description}
                      onChange={(e) => setNewCar({...newCar, description: e.target.value})}
                      rows={3}
                    />
                  </div>
                  <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700">
                    Ajouter la voiture
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      {/* Stats */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-white shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Véhicules disponibles</p>
                  <p className="text-3xl font-bold text-slate-900">{stats.total_available || 0}</p>
                </div>
                <Car className="w-8 h-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Véhicules vendus</p>
                  <p className="text-3xl font-bold text-slate-900">{stats.total_sold || 0}</p>
                </div>
                <Star className="w-8 h-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Prix moyen</p>
                  <p className="text-3xl font-bold text-slate-900">{formatPrice(stats.average_price || 0)}</p>
                </div>
                <div className="text-2xl">💰</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <Card className="bg-white shadow-lg">
          <CardContent className="p-6">
            <div className="space-y-6">
              <div className="flex items-center space-x-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <Input
                    placeholder="Rechercher par marque, modèle ou couleur..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 h-12 text-lg"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <Label>Marque</Label>
                  <Input
                    placeholder="Toutes les marques"
                    value={filters.brand}
                    onChange={(e) => setFilters({...filters, brand: e.target.value})}
                  />
                </div>
                <div>
                  <Label>Prix max (€)</Label>
                  <Input
                    type="number"
                    placeholder="Prix maximum"
                    value={filters.maxPrice}
                    onChange={(e) => setFilters({...filters, maxPrice: e.target.value})}
                  />
                </div>
                <div>
                  <Label>Année min</Label>
                  <Input
                    type="number"
                    placeholder="Année minimum"
                    value={filters.minYear}
                    onChange={(e) => setFilters({...filters, minYear: e.target.value})}
                  />
                </div>
                <div>
                  <Label>Carburant</Label>
                  <Select value={filters.fuelType} onValueChange={(value) => setFilters({...filters, fuelType: value === "tous" ? "" : value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Tous" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tous">Tous</SelectItem>
                      <SelectItem value="Essence">Essence</SelectItem>
                      <SelectItem value="Diesel">Diesel</SelectItem>
                      <SelectItem value="Électrique">Électrique</SelectItem>
                      <SelectItem value="Hybride">Hybride</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cars Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {filteredCars.length === 0 ? (
          <div className="text-center py-12">
            <Car className="w-16 h-16 mx-auto mb-4 text-slate-400" />
            <p className="text-xl text-slate-600">Aucune voiture trouvée</p>
            <p className="text-slate-500">Essayez de modifier vos critères de recherche</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredCars.map((car) => (
              <Card key={car.id} className="bg-white shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden group">
                <div className="relative overflow-hidden">
                  <img
                    src={car.image_url}
                    alt={`${car.brand} ${car.model}`}
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-4 right-4">
                    <Badge variant="secondary" className="bg-white/90 text-slate-700">
                      {car.year}
                    </Badge>
                  </div>
                </div>
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900">{car.brand}</h3>
                      <p className="text-lg text-slate-600">{car.model}</p>
                      <p className="text-2xl font-bold text-blue-600 mt-2">{formatPrice(car.price)}</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center space-x-2">
                        <Gauge className="w-4 h-4 text-slate-500" />
                        <span>{formatMileage(car.mileage)}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Fuel className="w-4 h-4 text-slate-500" />
                        <span>{car.fuel_type}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Settings className="w-4 h-4 text-slate-500" />
                        <span>{car.transmission}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 rounded-full" style={{backgroundColor: car.color.toLowerCase()}}></div>
                        <span>{car.color}</span>
                      </div>
                    </div>

                    <p className="text-slate-600 text-sm line-clamp-2">{car.description}</p>

                    <div className="flex space-x-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" className="flex-1">
                            <Eye className="w-4 h-4 mr-2" />
                            Voir
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-4xl" onInteractOutside={(e) => e.preventDefault()}>
                          <DialogHeader>
                            <DialogTitle>{car.brand} {car.model}</DialogTitle>
                          </DialogHeader>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <img
                              src={car.image_url}
                              alt={`${car.brand} ${car.model}`}
                              className="w-full h-64 object-cover rounded-lg"
                            />
                            <div className="space-y-4">
                              <div>
                                <h4 className="font-semibold text-lg">{formatPrice(car.price)}</h4>
                                <p className="text-slate-600">{car.year} • {formatMileage(car.mileage)}</p>
                              </div>
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div><span className="font-medium">Carburant:</span> {car.fuel_type}</div>
                                <div><span className="font-medium">Transmission:</span> {car.transmission}</div>
                                <div><span className="font-medium">Couleur:</span> {car.color}</div>
                              </div>
                              <div>
                                <h5 className="font-medium mb-2">Description</h5>
                                <p className="text-slate-600">{car.description}</p>
                              </div>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={() => handleDeleteCar(car.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="p-2 bg-blue-600 rounded-xl">
                <Car className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold">AutoVente Pro</h3>
            </div>
            <p className="text-slate-400">Votre plateforme de confiance pour la vente de véhicules d'exception</p>
            <div className="mt-6 text-sm text-slate-500">
              © 2025 AutoVente Pro. Tous droits réservés.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;