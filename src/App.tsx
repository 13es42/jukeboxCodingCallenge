import './App.css'
import { useState, useEffect } from 'react'
import { get } from './apiClient'

interface Pokemon {
    id: number;
    name: string;
    height: number;
    weight: number;
    sprites: {
        front_default: string;
    };
    types: Array<{
        type: {
            name: string;
        };
    }>;
    species: {
        url: string;
    };
}

interface PokemonWithEvolution extends Pokemon {
    evolutionChain: string[];
}

interface PokemonListItem {
    name: string;
    url: string;
}

function App() {
    const [pokemonList, setPokemonList] = useState<PokemonListItem[]>([]);
    const [currentPokemonBatch, setCurrentPokemonBatch] = useState<PokemonWithEvolution[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(0);
    const pokemonPerPage = 5;

    // need to find a way to batch fecthes and not get the entire list at once.
    useEffect(() => {
        const fetchAllPokemon = async () => {
            try {
                setLoading(true);
                const response: any = await get('https://pokeapi.co/api/v2/pokemon?limit=1025');
                setPokemonList(response.results);
                // Load the first batch
                if (response.results.length > 0) {
                    fetchPokemonBatch(0, response.results);
                }
            } catch (err) {
                setError('Failed to fetch Pokemon list');
            } finally {
                setLoading(false);
            }
        };

        fetchAllPokemon();
    }, []);

    const fetchEvolutionChain = async (pokemon: Pokemon): Promise<string[]> => {
        try {
            const speciesResponse: any = await get(pokemon.species.url);

            const evolutionResponse: any = await get(speciesResponse.evolution_chain.url);

            const chain: string[] = [];
            let current = evolutionResponse.chain;

            while (current) {
                chain.push(current.species.name);
                current = current.evolves_to[0];
            }

            return chain;
        } catch (err) {
            return [pokemon.name];
        }
    };

    const fetchPokemonBatch = async (page: number, pokemonListData: PokemonListItem[]) => {
        try {
            setLoading(true);
            setError(null);

            const startIndex = page * pokemonPerPage;
            const endIndex = Math.min(startIndex + pokemonPerPage, pokemonListData.length);
            const batchPromises = [];

            for (let i = startIndex; i < endIndex; i++) {
                batchPromises.push(get(`https://pokeapi.co/api/v2/pokemon/${pokemonListData[i].name}`));
            }

            const pokemonBatch = await Promise.all(batchPromises);

            const pokemonWithEvolutions = await Promise.all(
                pokemonBatch.map(async (pokemon: any) => {
                    const evolutionChain: any = await fetchEvolutionChain(pokemon);
                    return {
                        ...pokemon,
                        evolutionChain
                    };
                })
            );

            setCurrentPokemonBatch(pokemonWithEvolutions);
        } catch (err) {
            setError('Failed to fetch Pokemon details');
            setCurrentPokemonBatch([]);
        } finally {
            setLoading(false);
        }
    };

    const goToNext = () => {
        const nextPage = currentPage + 1;
        const maxPage = Math.ceil(pokemonList.length / pokemonPerPage) - 1;

        if (nextPage <= maxPage) {
            setCurrentPage(nextPage);
            fetchPokemonBatch(nextPage, pokemonList);
        }
    };

    const goToPrevious = () => {
        const prevPage = currentPage - 1;

        if (prevPage >= 0) {
            setCurrentPage(prevPage);
            fetchPokemonBatch(prevPage, pokemonList);
        }
    };

    return (
        <div className="App">
            <div className="pokedex">
                <div className="pokedex-header">
                    <h1 className="pokedex-title">SNAIL-A-DEX</h1>
                    <h1 className="pokedex-title">GOTTA CATCH 'EM ALL!</h1>
                    <div className="pokedex-screen">
                        <div className="screen-content">
                            {loading && (
                                <div className="loading">
                                    Searching for Pokemon...
                                </div>
                            )}

                            {error && (
                                <div>
                                    {error}
                                </div>
                            )}

                            {currentPokemonBatch.length > 0 && !loading && (
                                <div className="pokemon-grid">
                                    {currentPokemonBatch.map((pokemon) => (
                                        <div key={pokemon.id} className="pokemon-card">
                                            <div className="pokemon-image-container">
                                                <img
                                                    src={pokemon.sprites.front_default}
                                                    alt={pokemon.name}
                                                    className="pokemon-image"
                                                />
                                            </div>
                                            <div className="pokemon-info">
                                                <div className="pokemon-header">
                                                    <div className="pokemon-name">{pokemon.name}</div>
                                                    <div className="pokemon-id">#{pokemon.id.toString().padStart(3, '0')}</div>
                                                </div>

                                                <div className="pokemon-evolution">
                                                    <strong>Evolution chain:</strong> {pokemon.evolutionChain.join(' => ')}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="pokedex-controls">
                    <button
                        className="control-button"
                        onClick={goToPrevious}
                        disabled={loading || currentPage === 0}
                        title="Previous Page"
                    >
                        Previous
                    </button>
                    <button
                        className="control-button"
                        onClick={goToNext}
                        disabled={loading || currentPage >= Math.ceil(pokemonList.length / pokemonPerPage) - 1}
                        title="Next Page"
                    >
                        Next
                    </button>
                </div>
            </div>
        </div>
    )
}

export default App