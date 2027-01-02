import { useState } from 'react';
import { ScrollView, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { SlideButton } from '../components/SlideButton';
import { Box } from '../components/gluestack/box';
import { HStack } from '../components/gluestack/hstack';
import { Image } from '../components/gluestack/image';
import { Text } from '../components/gluestack/text';
import { VStack } from '../components/gluestack/vstack';
import type { IconName } from '../components/ui';
import { colors } from '../theme/theme';

const PAGES: { tag: string; lead: string; strong: string; icon: IconName }[] = [
  { tag: 'Plan visits faster', lead: 'Know your shops\nso that every visit', strong: 'counts.', icon: 'map-pin' },
  { tag: 'Orders in minutes', lead: 'Show the range,\ntake the order,', strong: 'on the spot.', icon: 'shopping-bag' },
  { tag: 'Your day, organised', lead: 'Tasks, attendance\nand expenses', strong: 'in one place.', icon: 'check-square' },
];

// Circle positions and sizes as fractions of the artwork's width; the first is the main one.
const CIRCLES = [
  { left: 0.23, top: 0.2, size: 0.54, tint: 'bg-card' },
  { left: 0.7, top: 0, size: 0.2, tint: 'bg-mint' },
  { left: 0, top: 0.74, size: 0.2, tint: 'bg-sky' },
  { left: 0.8, top: 0.8, size: 0.2, tint: 'bg-card' },
];
const SPARKS = [
  { left: 0.4, top: 0.07, size: 20, color: '#f2611d' },
  { left: 0.13, top: 0.3, size: 16, color: '#f2611d' },
  { left: 0.85, top: 0.5, size: 13, color: '#f2611d' },
  { left: 0.7, top: 0.74, size: 13, color: '#16a968' },
];

/** Shows the icon until the picture has actually arrived. */
function Bubble({ uri, icon, size }: { uri?: string; icon: IconName; size: number }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      {loaded ? null : <Feather name={icon} size={size * 0.34} color={colors.ink} />}
      {uri ? (
        <Image
          source={{ uri }}
          size="none"
          className="absolute"
          style={{ width: size * 0.74, height: size * 0.74, opacity: loaded ? 1 : 0 }}
          resizeMode="contain"
          alt=""
          onLoad={() => setLoaded(true)}
        />
      ) : null}
    </>
  );
}

export function WelcomeScreen() {
  const navigation = useNavigation<any>();
  const { width, height } = useWindowDimensions();
  const [page, setPage] = useState(0);
  // Real products fill the circles; icons stand in while loading or offline.
  const products = useQuery({
    queryKey: ['welcome-products'],
    queryFn: ({ signal }) => api.storeProducts({ page: 1, search: '', signal }),
    staleTime: Infinity,
  });
  const pictures = (products.data?.data ?? [])
    .map((product) => product.base_image?.medium_image_url)
    .filter((url): url is string => !!url && !url.includes('placeholder'));
  const art = Math.min(width - 40, height * 0.38, 400);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', paddingVertical: 16 }}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          onMomentumScrollEnd={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / width))}
        >
          {PAGES.map((item, pageIndex) => (
            <VStack key={item.tag} style={{ width }} className="items-center gap-5 px-5">
              <Box style={{ width: art, height: art, marginTop: art * 0.1 }}>
                {[1.12, 0.92, 0.72].map((scale) => (
                  <Box
                    key={scale}
                    className="absolute rounded-full bg-glow/40"
                    style={{ width: art * scale, height: art * scale, left: (art * (1 - scale)) / 2, top: art * 0.47 - (art * scale) / 2 }}
                  />
                ))}
                {CIRCLES.map((circle, index) => {
                  const size = art * circle.size;
                  return (
                    <Box
                      key={index}
                      className={`absolute items-center justify-center overflow-hidden rounded-full ${circle.tint}`}
                      style={{ width: size, height: size, left: art * circle.left, top: art * circle.top }}
                    >
                      <Bubble uri={pictures[pageIndex * CIRCLES.length + index]} icon={index ? (['map-pin', 'package', 'users'] as const)[index - 1] : item.icon} size={size} />
                    </Box>
                  );
                })}
                {SPARKS.map((spark, index) => (
                  <Box key={index} className="absolute" style={{ left: art * spark.left, top: art * spark.top }}>
                    <MaterialCommunityIcons name="star-four-points" size={spark.size} color={spark.color} />
                  </Box>
                ))}
              </Box>
              <Box className="rounded-full bg-card/80 px-6 py-3">
                <Text size="sm" className="font-medium">{item.tag}</Text>
              </Box>
            </VStack>
          ))}
        </ScrollView>

        <VStack className="gap-7 px-6 pt-5">
          <HStack className="justify-center gap-2" accessibilityLabel={`Page ${page + 1} of ${PAGES.length}`}>
            {PAGES.map((item, index) => (
              <Box key={item.tag} className={`h-1 rounded-full ${index === page ? 'w-8 bg-primary' : 'w-4 bg-foreground/20'}`} />
            ))}
          </HStack>
          <Text size="4xl" className="text-center leading-tight text-muted-foreground">
            {PAGES[page].lead}{'\n'}
            <Text size="4xl" className="font-semibold leading-tight text-foreground">{PAGES[page].strong}</Text>
          </Text>
          <SlideButton label="Let's get started!" onComplete={() => navigation.navigate('Login')} />
          <Text className="text-center text-muted-foreground">
            Do not have an account? <Text className="font-semibold">Ask your admin</Text>
          </Text>
        </VStack>
      </ScrollView>
    </SafeAreaView>
  );
}
