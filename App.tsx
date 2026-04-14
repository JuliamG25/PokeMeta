import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MenuScreen } from './src/screens/MenuScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { DetailScreen } from './src/screens/DetailScreen';
import { BestPokemonScreen } from './src/screens/BestPokemonScreen';
import { TypeChartScreen } from './src/screens/TypeChartScreen';
import { TypeDetailScreen } from './src/screens/TypeDetailScreen';
import { MovesListScreen } from './src/screens/MovesListScreen';
import { MoveDetailScreen, type PokemonResume } from './src/screens/MoveDetailScreen';
import { colors } from './src/theme/colors';
import { WebMaxWidth } from './src/components/WebMaxWidth';

export type AppRoute =
  | { name: 'menu' }
  | { name: 'pokedex' }
  | { name: 'best' }
  | { name: 'types' }
  | { name: 'moves' }
  | { name: 'moveDetail'; slug: string; resume?: PokemonResume }
  | { name: 'typeDetail'; slug: string }
  | {
      name: 'detail';
      pokemon: string;
      from: 'pokedex' | 'best' | 'move';
      moveSlug?: string;
    };

export default function App() {
  const [route, setRoute] = useState<AppRoute>({ name: 'menu' });

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <StatusBar style="light" />
        <WebMaxWidth>
          {route.name === 'menu' ? (
            <MenuScreen
              onPokedex={() => setRoute({ name: 'pokedex' })}
              onBest={() => setRoute({ name: 'best' })}
              onTypes={() => setRoute({ name: 'types' })}
              onMoves={() => setRoute({ name: 'moves' })}
            />
          ) : route.name === 'pokedex' ? (
            <HomeScreen
              onBackToMenu={() => setRoute({ name: 'menu' })}
              onOpenPokemon={(name) =>
                setRoute({ name: 'detail', pokemon: name, from: 'pokedex' })
              }
            />
          ) : route.name === 'best' ? (
            <BestPokemonScreen
              onBack={() => setRoute({ name: 'menu' })}
              onOpenPokemon={(name) =>
                setRoute({ name: 'detail', pokemon: name, from: 'best' })
              }
            />
          ) : route.name === 'types' ? (
            <TypeChartScreen
              onBack={() => setRoute({ name: 'menu' })}
              onSelectType={(slug) => setRoute({ name: 'typeDetail', slug })}
            />
          ) : route.name === 'moves' ? (
            <MovesListScreen
              onBack={() => setRoute({ name: 'menu' })}
              onSelectMove={(slug) => setRoute({ name: 'moveDetail', slug })}
            />
          ) : route.name === 'moveDetail' ? (
            <MoveDetailScreen
              slug={route.slug}
              resume={route.resume}
              onBack={() => {
                if (route.resume) {
                  setRoute({
                    name: 'detail',
                    pokemon: route.resume.pokemon,
                    from: route.resume.from,
                    moveSlug: route.resume.moveSlug,
                  });
                } else {
                  setRoute({ name: 'moves' });
                }
              }}
              onOpenPokemon={(name) =>
                setRoute({
                  name: 'detail',
                  pokemon: name,
                  from: 'move',
                  moveSlug: route.slug,
                })
              }
            />
          ) : route.name === 'typeDetail' ? (
            <TypeDetailScreen
              slug={route.slug}
              onBack={() => setRoute({ name: 'types' })}
            />
          ) : route.name === 'detail' ? (
            <DetailScreen
              name={route.pokemon}
              onBack={() => {
                if (route.from === 'move' && route.moveSlug) {
                  setRoute({ name: 'moveDetail', slug: route.moveSlug });
                } else if (route.from === 'pokedex') {
                  setRoute({ name: 'pokedex' });
                } else {
                  setRoute({ name: 'best' });
                }
              }}
              onOpenMove={(slug) =>
                setRoute({
                  name: 'moveDetail',
                  slug,
                  resume: {
                    pokemon: route.pokemon,
                    from: route.from,
                    moveSlug: route.moveSlug,
                  },
                })
              }
            />
          ) : null}
        </WebMaxWidth>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
